import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import ts from 'typescript'
import { computed, ref } from 'vue'

const source = readFileSync(new URL('../src/views/shop/PurchaseOptions.vue', import.meta.url), 'utf8')
const section = (start, end) => source.slice(source.indexOf('const ' + start), source.indexOf('const ' + end))
const setup = new Function('computed', 'ref', 'getBundlesForPurchase', ts.transpile(`
  const purchaseData = ref({ product: { gameKey: 'orbit-lock' }, bundles: [] })
  const isCodePurchaseEntry = ref(true)
  const hasPremiumAccess = ref(false)
  const bundlesFromApi = ref([])
  const runDiscountChecks = () => {}
  ${section('normalizedBundleType', 'discountCodeFromQuery')}
  ${section('loadBundlesForCurrentEntry', 'loadProductForCurrentEntry')}
  return { bundles, loadBundlesForCurrentEntry, hasPremiumAccess }
`, { target: ts.ScriptTarget.ES2022 }))

test('game code with no embedded bundles offers global Premium only to non-members', async () => {
  let calls = 0
  const view = setup(computed, ref, async () => {
    calls++
    return [{ bundleType: 'global', bundleId: 1 }, { bundleType: 'merchant', bundleId: 2 }]
  })
  view.loadBundlesForCurrentEntry()
  await Promise.resolve()
  assert.deepEqual(view.bundles.value.map(b => b.bundleId), [1])
  view.hasPremiumAccess.value = true
  view.loadBundlesForCurrentEntry()
  assert.deepEqual(view.bundles.value, [])
  assert.equal(calls, 1)
})
