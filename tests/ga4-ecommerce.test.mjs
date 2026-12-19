import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
import vm from 'node:vm'
import ts from 'typescript'

const fixture = (name = 'checkout.completed') => ({ name, data: {
  id: 'che_test', transaction_id: 'txn_test', currency_code: 'USD',
  customer: { email: 'private@example.com' }, custom_data: { email: 'private@example.com' },
  totals: { total: 21.6, tax: 3.6, subtotal: 20, discount: 2 },
  items: [{ price_id: 'pri_face', product: { id: 'pro_face', name: 'Watch Face' }, quantity: 2,
    totals: { total: 21.6, tax: 3.6, subtotal: 20, discount: 2 } }],
} })
function harness(storage = new Map(), gtag) {
  const calls = []
  const path = new URL('../src/utils/paddleAnalytics.ts', import.meta.url)
  const source = existsSync(path) ? readFileSync(path, 'utf8') : 'export async function trackPaddleEvent() {}'
  const context = vm.createContext({ exports: {}, setTimeout, clearTimeout, console,
    window: { gtag: gtag ?? ((...args) => { calls.push(args); args[2]?.event_callback?.() }),
      localStorage: { getItem: k => storage.get(k) ?? null, setItem: (k,v) => storage.set(k,v) } } })
  vm.runInContext(ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText, context)
  return { track: context.exports.trackPaddleEvent, calls, context }
}
test('completed checkout sends discounted tax-exclusive purchase with no personal data', async () => {
  const h = harness(); await h.track(fixture())
  assert.equal(h.calls.length, 1)
  const [command, name, p] = h.calls[0]
  assert.equal(command, 'event'); assert.equal(name, 'purchase')
  assert.equal(p.transaction_id, 'txn_test'); assert.equal(p.currency, 'USD')
  assert.equal(p.value, 18); assert.equal(p.tax, 3.6)
  assert.equal(p.items[0].price, 9); assert.equal(p.items[0].quantity, 2)
  assert.ok(!JSON.stringify(p).includes('private@example.com'))
})
test('loaded checkout sends begin only once, updates/closed/errors never imply purchase', async () => {
  const h = harness()
  for (const name of ['checkout.loaded','checkout.loaded','checkout.updated','checkout.closed','checkout.error']) await h.track(fixture(name))
  assert.equal(h.calls.length, 1); assert.equal(h.calls[0][1], 'begin_checkout')
})
test('purchase deduplicates concurrent callbacks and reloads but allows another transaction', async () => {
  const storage = new Map(); const h = harness(storage)
  await Promise.all([h.track(fixture()), h.track(fixture())])
  assert.equal(h.calls.length, 1)
  const next = harness(storage); await next.track(fixture()); assert.equal(next.calls.length, 0)
  const other = fixture(); other.data.transaction_id = 'txn_other'; await next.track(other)
  assert.equal(next.calls.length, 1)
})
test('invalid payloads do not invent revenue or a transaction ID', async () => {
  const h = harness()
  for (const mutate of [d => delete d.transaction_id, d => delete d.currency_code,
    d => d.items = [], d => d.totals.total = NaN, d => d.items[0].quantity = 0]) {
    const e = fixture(); mutate(e.data); await h.track(e)
  }
  assert.equal(h.calls.length, 0)
})
test('missing or throwing GA and unavailable storage do not break checkout', async () => {
  const h = harness(); h.context.window.gtag = undefined; await h.track(fixture())
  h.context.window.gtag = () => { throw Error('blocked') }; await h.track(fixture())
  h.context.window.localStorage = { getItem() { throw Error('blocked') }, setItem() { throw Error('blocked') } }
  h.context.window.gtag = (...args) => { h.calls.push(args); args[2].event_callback?.() }
  await h.track(fixture()); assert.equal(h.calls.length, 1)
})
test('purchase waits for GA callback, with a bounded fallback for blocked transport', async () => {
  let params; const h = harness(new Map(), (...args) => { params = args[2] })
  let done = false; const p = h.track(fixture()).then(() => { done = true })
  await Promise.resolve(); assert.equal(done, false)
  assert.equal(typeof params.event_callback, 'function'); params.event_callback(); await p
  const blocked = harness(new Map(), () => {}); await blocked.track(fixture())
})
test('multi-item cart and zero-decimal currency preserve Paddle.js major units', async () => {
  const h = harness(); const e = fixture()
  e.data.currency_code = 'JPY'
  e.data.items = [
    {price_id:'pri_a',quantity:2,totals:{total:2200,tax:200}},
    {price_id:'pri_b',quantity:1,totals:{total:550,tax:50}},
  ]
  e.data.totals = {total:2750,tax:250}
  await h.track(e)
  const p = h.calls[0][2]
  assert.equal(p.value,2500); assert.equal(p.items[0].price,1000); assert.equal(p.items[1].price,500)
})
test('fully discounted purchase records zero revenue rather than falling back to list price', async () => {
  const h = harness(); const e = fixture()
  e.data.totals = {total:0,tax:0}; e.data.items[0].totals = {total:0,tax:0}
  await h.track(e); assert.equal(h.calls[0][2].value,0); assert.equal(h.calls[0][2].items[0].price,0)
})
test('all checkout flows rebind the shared handler before opening', () => {
  for (const path of ['views/StudioMembership.vue', 'views/shop/Checkout.vue', 'views/shop/CheckoutSubscription.vue', 'composables/useCartCheckout.ts']) {
    const source = readFileSync(new URL('../src/' + path, import.meta.url), 'utf8')
    const bind = source.lastIndexOf('initializePaddle(')
    assert.ok(bind > source.indexOf('await requireCheckoutAdmission()') && bind < source.indexOf('Paddle.Checkout.open('), path)
  }
})

test('slow analytics cannot reorder close before completion or process the same payment twice', async () => {
  const source = readFileSync(new URL('../src/utils/paddle.ts', import.meta.url), 'utf8')
    .replace("import { trackPaddleEvent } from './paddleAnalytics'", '')
    .replaceAll('import.meta.env.VITE_WRISTO_PADDLE_CLIENT_TOKEN', "'fixture'")
    .replaceAll('import.meta.env.VITE_WRISTO_PADDLE_ENVIRONMENT', "'sandbox'")
  let release, notify
  const events = []
  const context = { exports:{}, trackPaddleEvent: event => event.name === 'checkout.completed'
    ? new Promise(resolve => { release = resolve }) : Promise.reject(Error('analytics offline')) }
  vm.runInNewContext(ts.transpile(source, {module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}), context)
  context.exports.initializePaddle({Initialized:true,Update(options){notify = options.eventCallback}}, event => events.push(event.name))
  const pending = [notify(fixture()),notify(fixture('checkout.closed')),notify(fixture())]
  await new Promise(resolve => setImmediate(resolve))
  assert.deepEqual(events, [])
  release()
  await Promise.all(pending)
  assert.deepEqual(events, ['checkout.completed','checkout.closed'])
})

test('production purchase sends Ads conversion with dynamic revenue and deduplicates', async () => {
  const storage = new Map(); const h = harness(storage)
  h.context.window.location = { hostname: 'www.wristo.io' }
  await h.track(fixture('checkout.loaded'))
  assert.equal(h.calls.filter(c => c[1] === 'conversion').length, 0)
  await Promise.all([h.track(fixture()), h.track(fixture())])
  const ads = h.calls.filter(c => c[1] === 'conversion')
  assert.equal(ads.length, 1)
  assert.equal(ads[0][2].send_to, 'AW-18501541110/Iv5iCNKc_8IdEPa5nPZE')
  assert.equal(ads[0][2].value, 18)
  assert.equal(ads[0][2].currency, 'USD')
  assert.equal(ads[0][2].transaction_id, 'txn_test')
  assert.ok(!JSON.stringify(ads).includes('private@example.com'))
  const reload = harness(storage); reload.context.window.location = { hostname: 'www.wristo.io' }
  await reload.track(fixture()); assert.equal(reload.calls.length, 0)
})
test('purchase waits for both GA and Ads delivery callbacks', async () => {
  const callbacks = []; const h = harness(new Map(), (...args) => callbacks.push(args[2].event_callback))
  h.context.window.location = { hostname: 'wristo.io' }
  let done = false; const delivery = h.track(fixture()).then(() => { done = true })
  assert.equal(callbacks.length, 2)
  callbacks[0](); await Promise.resolve(); assert.equal(done, false)
  callbacks[1](); await delivery; assert.equal(done, true)
})
