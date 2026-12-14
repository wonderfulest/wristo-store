import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import vm from 'node:vm'
import ts from 'typescript'

function page({ free = false, loggedIn = false, invalid = false } = {}) {
  const component = readFileSync(new URL('../src/views/shop/CodeInput.vue', import.meta.url), 'utf8')
  const source = component.split('<script setup lang="ts">')[1].split('</script>')[0].replace(/^import .*\n/gm, '')
  const routes = [], stored = [], calls = []
  const context = vm.createContext({
    ref: value => ({ value }), computed: fn => ({ get value() { return fn() } }), onMounted: () => {},
    useRouter: () => ({ push: value => routes.push(value) }), useRoute: () => ({ query: {} }),
    useShopOptionsStore: () => ({ setData: data => stored.push(data), setDiscountCode: () => {} }),
    useUserStore: () => ({ userInfo: loggedIn ? { id: 1 } : null }),
    useLocaleStore: () => ({ currentLocale: 'en' }), useI18n: () => ({ t: key => key }),
    addLocaleToPath: path => path, activationFeedback: () => ({}),
    checkPurchaseByToken: async code => { calls.push(['check', code]); return { isPurchase: false } },
    sendFreeCode: async (email, code) => { calls.push(['send', email, code]); return { delivered: true } },
    purchaseByCode: async (code, proof) => {
      calls.push(['purchase', code])
      if (invalid) throw { code: 400, msg: 'Invalid code' }
      if (free && !proof) return { emailVerificationRequired: true }
      if (free && (proof.email !== 'user@example.com' || proof.emailCode !== '654321')) throw { code: 400 }
      return { activated: free, product: {}, bundles: [], request: {} }
    }, console,
  })
  vm.runInContext(ts.transpileModule(source + '\nglobalThis.page = { code, success, error, loading, needsEmail, email, emailCode, handleContinue };', {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.None },
  }).outputText, context)
  context.page.code.value = '012345'
  return { ...context.page, routes, stored, calls }
}

for (const loggedIn of [false, true]) {
  test('free activation requires a verified email, loggedIn=' + loggedIn, async () => {
    const view = page({ free: true, loggedIn })
    await view.handleContinue()
    assert.equal(view.needsEmail.value, true)
    assert.equal(view.success.value, '')
    view.email.value = 'user@example.com'
    await view.handleContinue()
    assert.deepEqual(view.calls.at(-1), ['send', 'user@example.com', '012345'])
    view.emailCode.value = '000000'
    await view.handleContinue()
    assert.equal(view.error.value, 'code.freeInvalid')
    assert.equal(view.success.value, '')
    view.emailCode.value = '654321'
    await view.handleContinue()
    assert.equal(view.success.value, 'code.successDefault')
    assert.equal(view.needsEmail.value, false)
    assert.equal(view.routes.length, 0)
    assert.equal(view.stored.length, 0)
    assert.equal(view.loading.value, false)
  })
}

test('paid code still opens purchase options', async () => {
  const view = page()
  await view.handleContinue()
  assert.equal(view.routes[0].path, '/purchase-options')
  assert.equal(view.stored.length, 1)
  assert.equal(view.success.value, '')
})

test('invalid code displays error without success or navigation', async () => {
  const view = page({ invalid: true })
  await view.handleContinue()
  assert.equal(view.error.value, 'Invalid code')
  assert.equal(view.success.value, '')
  assert.equal(view.routes.length, 0)
})
