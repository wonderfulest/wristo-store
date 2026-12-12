import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { transform } from 'esbuild'

const source = readFileSync(new URL('../src/utils/discovery.ts', import.meta.url), 'utf8')
const { code } = await transform(source, { loader: 'ts', format: 'esm' })
const { matchesPrice, pickSeeds, blend } = await import('data:text/javascript,' + encodeURIComponent(code))
const items = (...ids) => ids.map(appId => ({ appId }))

test('price bands respect free, unknown prices and exact USD thresholds', () => {
  const amounts = [undefined, null, -1, 0, 2.99, 3, 4]
  assert.deepEqual(amounts.filter(n => matchesPrice(n, 'free')), [0])
  assert.deepEqual(amounts.filter(n => matchesPrice(n, 'paid')), [2.99, 3, 4])
  assert.deepEqual(amounts.filter(n => matchesPrice(n, 'under3')), [0, 2.99])
  assert.deepEqual(amounts.filter(n => matchesPrice(n, 'from3')), [3, 4])
})
test('interests include recent and saved faces and deduplicate repeated views', () => {
  assert.deepEqual(pickSeeds(items(7,4,9), items(2,1)), items(7,2,4))
  assert.deepEqual(pickSeeds(items(7), items(7,1)), items(7,1))
  assert.deepEqual(pickSeeds([], []), [])
})
test('recommendations alternate sources, skip known faces and suppress duplicates', () => {
  assert.deepEqual(blend([items(5,4,8,10), items(3,4,7), items(9,6)], new Set([5,6])), items(3,9,4,8,7,10))
  assert.deepEqual(blend([], new Set()), [])
})
