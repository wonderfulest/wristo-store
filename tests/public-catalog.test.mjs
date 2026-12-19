import test from 'node:test'
import assert from 'node:assert/strict'
import { publicCatalog } from '../scripts/public-catalog.mjs'
const row = appId => ({appId, name: 'Face'})
const fixture = async page => ({code:0, data: typeof page === 'number'
  ? {pageNum:page, pages:2, total:2, list:[row(page)]}
  : [row(1), row(3), {...row(4), publiclyVisible:false}]})
test('merges overlapping feeds and excludes hidden products', async () => {
  assert.deepEqual((await publicCatalog(fixture)).map(x => x.appId), [1,3,2])
})
test('rejects repeated or partial pages', async () => {
  for (const list of [[row(1)], []]) await assert.rejects(publicCatalog(async page => {
    const result = await fixture(page)
    if (page === 2) result.data.list = list
    return result
  }))
})
