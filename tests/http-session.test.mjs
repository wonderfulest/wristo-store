import assert from 'node:assert/strict'
import test from 'node:test'
import vm from 'node:vm'
import { readFileSync } from 'node:fs'
import ts from 'typescript'
import axios from 'axios'

const read = name => readFileSync(new URL('../src/' + name, import.meta.url), 'utf8')
const compile = code => ts.transpileModule(code.replaceAll('import.meta.env', '{}'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText

function setup(path = '/en/user/cart?view=all#items') {
  const user = { token: 'before', userInfo: { id: 10 } }
  const messages = []
  const location = new URL(path, 'https://example.test')
  const timers = new Map()
  function storage() {
    const map = new Map()
    return { getItem: k => map.get(k) ?? null, setItem: (k,v) => map.set(k,v), removeItem: k => map.delete(k) }
  }
  const localStorage = storage()
  const sessionStorage = storage()
  let id = 0
  const window = {
    location,
    setTimeout(fn) { timers.set(++id, fn); return id },
    clearTimeout(key) { timers.delete(key) },
  }
  const deps = {
    axios: { default: axios },
    'element-plus': { ElMessage: { error: text => messages.push(text) } },
    '@/composables/selectedDevice': { selectedDevice: { value: null } },
    '@/store/user': { useUserStore: () => user },
    '@/store/locale': { useLocaleStore: () => ({ currentLocale: 'en' }) },
    '@/i18n': { translate: s => s },
    '@/constant/errorCode': { BizErrorCode: { SUCCESS: 0 } },
  }
  function load(name) {
    const exports = {}
    vm.runInNewContext(compile(read(name)), { exports, require: key => deps[key], console,
      URL, window, sessionStorage, localStorage, setTimeout: window.setTimeout, clearTimeout: window.clearTimeout })
    return exports
  }
  const redirect = deps['@/utils/ssoRedirect'] = load('utils/ssoRedirect.ts')
  const client = load('config/axios.ts').default
  const changeSession = () => {
    user.token = 'after'
    user.userInfo = { id: 20 }
    localStorage.setItem('wristo-user', JSON.stringify(user))
  }
  const fire = () => {
    for (const [id, run] of timers) { timers.delete(id); run() }
  }
  return { client, user, messages, sessionStorage, localStorage, location, redirect, changeSession, fire, timers }
}

for (const scenario of ['success', 'business error', '403', 'offline']) {
  test('the previous account cannot deliver ' + scenario + ' to the new session', async () => {
    const { client, messages, user, changeSession, timers } = setup()
    const pending = client.get('/users/info?populate=*', { adapter: async config => {
      assert.equal(config.headers.Authorization, 'Bearer before')
      changeSession()
      if (scenario === 'offline') throw { config }
      if (scenario === '403') throw { config, response: { status: 403 } }
      const code = scenario === 'success' ? 0 : 409
      return { config, status: 200, data: { code, data: { id: 10 } } }
    } })
    await assert.rejects(pending, error => axios.isCancel(error))
    assert.deepEqual(messages, [])
    assert.equal(user.userInfo.id, 20)
    assert.equal(timers.size, 0)
  })
}

test('the original request keeps its owner even if login changes before its first microtask', async () => {
  const { client, changeSession } = setup()
  let sent
  const pending = client.post('/users/update/my-info', { nickname: 'Old' }, { adapter: async config => {
    sent = config.headers.Authorization
    return { config, status: 200, data: { code: 0, data: true } }
  } })
  changeSession()
  await assert.rejects(pending, error => axios.isCancel(error))
  assert.equal(sent, 'Bearer before')
})

test('staged profile uses the exchanged bearer without replacing or expiring the active user', async () => {
  const { client, user, timers, messages } = setup()
  let sent
  await assert.rejects(client.get('/users/info', { headers: { Authorization: 'Bearer staged' }, adapter: async config => {
    sent = config.headers.Authorization
    throw { config, response: { status: 401 } }
  } }))
  assert.equal(sent, 'Bearer staged')
  assert.equal(user.token, 'before')
  assert.equal(timers.size, 0)
  assert.deepEqual(messages, [])
})

for (const status of [200, 401]) {
  test('active profile expiry handled once for HTTP ' + status + ', a newer login cancels delayed navigation', async () => {
    const { client, user, timers, messages, fire, location, changeSession, redirect } = setup()
    const adapter = async config => {
      const response = { status, data: { code: 401, msg: 'Not logged in' }, config }
      if (status === 401) throw { config, response }
      return response
    }
    await Promise.allSettled([client.get('/users/info?populate=*', { adapter }), client.get('/users/info', { adapter })])
    assert.equal(user.token, '')
    assert.equal(user.userInfo, null)
    assert.equal(messages.length, 1)
    assert.equal(timers.size, 1)
    changeSession()
    fire()
    assert.equal(location.pathname, '/en/user/cart')
    redirect.redirectToSsoLogin('store')
    fire()
    assert.equal(location.pathname, '/login')
  })
}

for (const url of ['/auth/logout', '/public/sso/token']) {
  test(url + ' failures never trigger sign-in redirects', async () => {
    const { client, timers, messages } = setup()
    await assert.rejects(client.post(url, {}, { adapter: async config => {
      throw { config, response: { status: 401 } }
    } }))
    assert.equal(timers.size, 0)
    assert.deepEqual(messages, [])
  })
}

test('inline billing errors are not duplicated as popups, other errors still surface', async () => {
  const { client, messages } = setup()
  const adapter = async config => ({ config, status: 200, data: { code: 409, msg: 'Plan changed' } })
  await assert.rejects(client.post('/v1/user/subscriptions/pause-with-reason', {}, { adapter }))
  assert.deepEqual(messages, [])
  await assert.rejects(client.get('/users/info', { adapter }))
  assert.equal(messages.length, 1)
})

const key = 'wristo:sso:return-path'
test('a callback retry keeps the original destination and consumes it only once', () => {
  const { sessionStorage, redirect, fire } = setup('/auth/callback?code=stale')
  sessionStorage.setItem(key, '/zh/user/cart?src=product#coupon')
  redirect.redirectToSsoLogin('store')
  fire()
  assert.equal(sessionStorage.getItem(key), '/zh/user/cart?src=product#coupon')
  assert.equal(redirect.takeSsoReturnPath(), '/zh/user/cart?src=product#coupon')
  assert.equal(redirect.takeSsoReturnPath(), '/')
})

for (const path of ['/auth/callback?code=old', '/en/auth/callback/', '//example.test/path', 'invalid']) {
  test('ignore a stale return destination ' + path, () => {
    const { sessionStorage, redirect } = setup()
    sessionStorage.setItem(key, path)
    assert.equal(redirect.takeSsoReturnPath(), '/')
    assert.equal(sessionStorage.getItem(key), null)
  })
}

test('a guarded route can save the destination before the current URL changes', () => {
  const { sessionStorage, redirect, fire } = setup('/en')
  redirect.redirectToSsoLogin('store', 0, { returnPath: '/en/user/activation-records' })
  fire()
  assert.equal(sessionStorage.getItem(key), '/en/user/activation-records')
})
