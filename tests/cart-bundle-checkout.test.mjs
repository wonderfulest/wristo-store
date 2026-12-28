import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import ts from 'typescript'
const source = readFileSync(new URL('../src/views/user-center/CartList.vue', import.meta.url), 'utf8')
const body = source.slice(source.indexOf('const openInlineCheckout ='), source.indexOf('const handleCheckout ='))
async function run(purchased, type, changeEmail = false) {
  const events = [], state = { value: '' }, input = { value: 'member@example.com' }
  const deps = {
    mounted: true, cartRevision: 0, loading: {value: false}, refreshingCart: {value: false},
    cartItems: {}, nextTick: async () => {},
    cartStore: { items: [{appId: 1}], applyPreview() {} }, premium: {value: false},
    rebuildingInlineCheckout: false, resolveCheckoutEmail: () => input.value,
    checkoutEmail: { value: '' }, checkoutEmailInput: input, normalizeEmail: s => s,
    receipt: { value: { confirm: async () => { events.push('email') } } },
    refreshCartItems: async () => {}, cartCheckoutItems: () => [{ appId: 1, quantity: 1 }],
    closeCheckout: () => {}, inlineCheckoutVisible: { value: false }, checkout: async () => events.push('payment'),
    checking: { value: false }, purchaseConflicts: { value: {} },
    checkCartPurchases: async () => { events.push('check'); if (changeEmail) input.value = 'other@example.com'; return { hasPurchasedItems: purchased, items: [{ appId: 1, purchased, purchaseType: type }] } },
    bundleEntitlementEmail: state, cartCheckoutSignature: { value: '1:2.39' },
    ElMessage: { warning: () => events.push('warning') }, t: s => s,
  }
  await new Function(...Object.keys(deps), `${ts.transpile(body, { target: ts.ScriptTarget.ES2022 })}; return openInlineCheckout()`)(...Object.values(deps))
  return { events, email: state.value }
}
test('bundle bypasses verification and payment', async () => {
  assert.deepEqual(await run(true, 'bundle'), { events: ['check'], email: 'member@example.com' })
})
test('uncovered buyer checks before sending code', async () => {
  assert.deepEqual((await run(false)).events, ['check', 'email'])
})
test('direct purchase stays a conflict', async () => {
  assert.deepEqual(await run(true, 'app'), { events: ['check', 'warning'], email: '' })
})
test('changed email discards old result', async () => {
  assert.deepEqual(await run(true, 'bundle', true), { events: ['check'], email: '' })
})
