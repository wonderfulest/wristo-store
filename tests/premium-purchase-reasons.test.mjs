import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'

const read = (path) => readFile(new URL(path, import.meta.url), 'utf8')

test('Premium copy focuses on lifetime access, current catalog size and future releases', async () => {
  const i18n = await read('../src/i18n.ts')

  const descriptions = i18n.split('\n').filter(line => line.includes("'purchase.premiumBundleDesc':"))
  assert.ok(descriptions.length > 1)
  for (const line of descriptions) {
    assert.match(line, /\{count\}/)
    assert.doesNotMatch(line, /10000\+/)
  }
  assert.match(descriptions[0], /Why Go Premium\?.*Lifetime Updates.*future releases.*One-Time Upgrade/)
})

test('PurchaseCard separates each Premium reason label from its explanation', async () => {
  const purchaseCard = await read('../src/components/PurchaseCard.vue')

  assert.match(purchaseCard, /description-reason-label/)
  assert.match(purchaseCard, /description-reason-separator/)
  assert.match(purchaseCard, /description-reason-detail/)
  assert.match(purchaseCard, /indexOf\(' - '\)/)
})
