import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import vm from 'node:vm'
import ts from 'typescript'

const compile = file => ts.transpile(readFileSync(new URL('../src/' + file, import.meta.url), 'utf8')
  .replaceAll('import.meta.env.VITE_WRISTO_PADDLE_CLIENT_TOKEN', "'fixture'")
  .replaceAll('import.meta.env.VITE_WRISTO_PADDLE_ENVIRONMENT', "'sandbox'"),
  { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 })

const cart = compile('composables/useCartCheckout.ts')
const paddle = compile('utils/paddle.ts')
const pending = () => {
  let resolve, reject
  const promise = new Promise((yes, no) => { resolve = yes; reject = no })
  return { promise, resolve, reject }
}
const tick = () => new Promise(resolve => setImmediate(resolve))
const items = [{ appId: 7, quantity: 1 }]
const order = (id, amount = 299) => ({
  transactionId: id, subtotal: amount, discountAmount: 0, estimatedTotal: amount, grandTotal: amount,
  items: [{ ...items[0], amount }],
})
const email = 'buyer@example.test'
function session(overrides = {}) {
  const calls = [], notices = [], opened = [], callbacks = []
  const Checkout = {
    open: data => opened.push(data.transactionId),
    close: () => calls.push('close'),
  }
  const window = {
    location: { href: '/cart' },
    Paddle: { Initialized: true, Checkout, Update(options) { callbacks.push(options.eventCallback) } },
  }
  const modules = {
    vue: { ref: value => ({ value }) },
    'element-plus': { ElMessage: { warning: m => notices.push(m), error: m => notices.push(m) } },
    '@/store/locale': { useLocaleStore: () => ({ currentLocale: 'en' }) },
    '@/i18n': { translate: key => key },
    '@/api/purchase': {
      createCartCheckout: async () => { calls.push('create'); return order('txn_good') },
      requireCheckoutAdmission: async () => { calls.push('admission') },
      purchaseCallback: async data => calls.push(data.transaction_id),
      ...overrides,
    },
    './paddleAnalytics': { trackPaddleEvent: async () => {} },
  }
  const run = code => {
    const output = {}
    vm.runInNewContext(code, { exports: output, require: id => {
      assert.ok(id in modules, id)
      return modules[id]
    }, window, console: { warn() {}, error() {} } })
    return output
  }
  modules['@/utils/paddle'] = { ...run(paddle), loadPaddle: overrides.loadPaddle ?? (async () => {}) }
  const { useCartCheckout } = run(cart)
  return { ...useCartCheckout(), second: useCartCheckout, calls, notices, opened, callbacks, window }
}

test('closing during SDK loading prevents order creation', async () => {
  const load = pending()
  const h = session({ loadPaddle: () => load.promise })
  const first = h.checkout(items, email)
  h.closeCheckout()
  load.resolve()
  await first
  assert.deepEqual(h.opened, [])
  assert.deepEqual(h.calls, [])
  assert.equal(h.loading.value, false)
})

test('an old response cannot reopen checkout or replace the callback of its successor', async () => {
  const old = pending()
  let n = 0
  const h = session({ createCartCheckout: async () => ++n === 1 ? old.promise : order('txn_new') })
  const first = h.checkout(items, email)
  await tick()
  h.closeCheckout()
  await h.checkout(items, email)
  old.resolve(order('txn_old'))
  await first
  assert.deepEqual(h.opened, ['txn_new'])
  assert.ok(h.loading.value)
  await h.callbacks[0]({name:'checkout.completed', data:{transaction_id:'txn_new'}})
  assert.deepEqual(h.calls, ['admission', 'txn_new'])
})

test('a late admission rejection cannot reset a newer checkout', async () => {
  const old = pending()
  let n = 0
  const h = session({ requireCheckoutAdmission: async () => ++n === 1 ? old.promise : true })
  const first = h.checkout(items, email)
  await tick()
  h.closeCheckout()
  await h.checkout(items, email)
  old.reject(new Error('late'))
  await first
  assert.equal(h.loading.value, true)
  await h.callbacks[0]({name:'checkout.completed', data:{transaction_id:'txn_good'}})
  assert.equal(h.window.location.href, '/payment/success')
})

test('another component cannot close the active payment and duplicate clicks open once', async () => {
  const h = session()
  await Promise.all([h.checkout(items, email), h.checkout(items, email)])
  h.second().closeCheckout()
  assert.deepEqual(h.calls, ['create', 'admission'])
  assert.deepEqual(h.opened, ['txn_good'])
  await h.callbacks[0]({name:'checkout.closed', data:{transaction_id:'txn_good'}})
  assert.equal(h.loading.value, false)
})

test('unrelated events cannot consume the single completion of a checkout', async () => {
  const h = session()
  let paid = 0
  await h.checkout(items, email, () => { paid++ })
  const notify = h.callbacks[0]
  await notify({name:'checkout.completed', data:{transaction_id:'txn_other'}})
  await Promise.all(['txn_good','txn_good'].map(transactionId =>
    notify({name:'checkout.completed', data:{transactionId}})))
  assert.equal(paid, 1)
  assert.deepEqual(h.calls, ['create', 'admission', 'txn_good'])
})

test('price or product drift and a blank transaction ID stop before admission', async () => {
  for (const received of [order('  '), order('txn_price', 400),
    { ...order('txn_other'), items: [{appId: 8, quantity: 1, amount: 299}] },
    { ...order('txn_total'), grandTotal: 999 }]) {
    const h = session({ createCartCheckout: async () => received })
    await h.checkout(items, email, undefined, { expectedAmounts: [299], expectedTotal: 299 })
    assert.deepEqual(h.opened, [])
    assert.deepEqual(h.calls, [])
    assert.equal(h.loading.value, false)
    assert.equal(h.notices.length, 1)
  }
})

test('admission failure releases the attempt for retry', async () => {
  let n = 0
  const h = session({ requireCheckoutAdmission: async () => { if (++n === 1) throw Error('paused') } })
  await h.checkout(items, email)
  assert.equal(h.loading.value, false)
  assert.deepEqual(h.opened, [])
  await h.checkout(items, email)
  assert.deepEqual(h.opened, ['txn_good'])
})
