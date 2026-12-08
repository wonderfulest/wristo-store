import assert from 'node:assert/strict'
import test from 'node:test'
import { isSearchQuery } from '../src/utils/searchQuery.ts'

test('accepts single Han characters and normal queries but not empty or single Latin input', () => {
  for (const query of ['猫', '花', 'chr', 'Puink', '98907', 'Watch Code']) assert.equal(isSearchQuery(query), true, query)
  for (const query of ['', ' ', 'c', ' ｃ ']) assert.equal(isSearchQuery(query), false, query)
})
