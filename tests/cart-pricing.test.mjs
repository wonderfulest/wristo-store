import assert from 'node:assert/strict'
import test from 'node:test'
import { cartPricing } from '../src/utils/cartPricing.ts'

test('checkout matches backend half-up cents even for a decimal subtotal just below a rounding boundary', () => {
  assert.deepEqual(cartPricing([{ price: 2.01 }, { price: 2.44 }]), {
    amounts: [201, 244], subtotal: 445, eligibleCount: 2, rate: 10, discount: 45, total: 400,
  })
})

test('the full cart discount ladder counts only paid items', () => {
  for (const [count, rate] of [0, 0, 10, 15, 15, 20, 20].entries()) {
    const items = [...Array(count).fill({ price: 2.5 }), { price: 0 }, { price: 0 }]
    const totals = cartPricing(items)
    assert.equal(totals.eligibleCount, count)
    assert.equal(totals.rate, rate)
    assert.equal(totals.total + totals.discount, count * 250)
  }
})
