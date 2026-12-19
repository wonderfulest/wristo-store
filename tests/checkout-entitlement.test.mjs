import test from 'node:test'
import assert from 'node:assert/strict'
import vm from 'node:vm'
import { readFileSync } from 'node:fs'
import ts from 'typescript'

const source = readFileSync(new URL('../src/views/shop/Checkout.vue', import.meta.url), 'utf8')
const handler = source.slice(source.indexOf('const handlePayment ='), source.indexOf('</script>', source.indexOf('const handlePayment =')))
const script = ts.transpileModule(handler, { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText

async function checkout(response) {
  const calls = []
  const context = {
    disposed: false, checkoutOpening: { value: false }, isWristoPremiumBundle: { value: false },
    email: { value: 'buyer@example.com' }, accountEmail: { value: '' }, emailError: {},
    normalizeEmail: x => x, validateEmail: () => true, isBundleTokenFlow: { value: false },
    request: { value: { appid: 42, accounttoken: 'watch' } },
    checkPurchase: async req => {
      calls.push([req.email, req.appId, req.accountToken])
      return response
    },
    activationFeedback: res => ({ manage: !!res.reason && res.reason.endsWith('_LIMIT') }),
    store: { setPurchaseInfo: p => calls.push(p.id) },
    router: { push: route => calls.push(route.name || route) },
    receipt: { value: { confirm: async () => { calls.push('receipt') } } },
    t: key => key, locale: {}, addLocaleToPath: path => path,
    ElMessageBox: { alert: async () => calls.push('alert') }
  }
  await vm.runInNewContext(script + '\nhandlePayment()', context)
  assert.equal(context.checkoutOpening.value, false)
  assert.deepEqual(calls.shift(), ['buyer@example.com', 42, 'watch'])
  return calls
}

test('owned watch face unlocks before receipt verification', async () => {
  assert.deepEqual(await checkout({ isPurchase: true, purchase: { id: 7 } }), [7, 'AutoUnlock'])
})
test('new buyer still needs receipt confirmation', async () => {
  assert.deepEqual(await checkout({ isPurchase: false, reason: 'PURCHASE_NOT_FOUND' }), ['receipt'])
})
test('device limit leads to management without payment', async () => {
  assert.deepEqual(await checkout({ isPurchase: false, reason: 'BUNDLE_DEVICE_LIMIT' }), ['alert', '/user/activation-records'])
})
