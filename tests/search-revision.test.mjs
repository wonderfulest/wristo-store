import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { transform } from 'esbuild'
import { ref } from 'vue'

const source = await readFile(new URL('../src/views/search/SearchView.vue', import.meta.url), 'utf8')
const { code } = await transform(source.slice(source.indexOf('const isFetchingMore ='), source.indexOf('const retrySearch =')) +
  source.slice(source.indexOf('const loadNextPage ='), source.indexOf('const handlePageChange =')), {loader: 'ts'})
function setup() {
  const jobs = []
  const query = () => new Promise((resolve, reject) => jobs.push({ resolve, reject }))
  const state = { ref, searchProductsV2: query, getHotProducts: query, isSearchQuery: Boolean,
    SEARCH_RESULT_LIMIT: 100, pageNum: ref(1), pages: ref(0), pageSize: ref(24), total: ref(0),
    searchTerm: ref('a'), loading: ref(false), loadError: ref(false), loadMoreError: ref(false),
    canLoadMore: ref(true), searchResults: ref([]), console: { error() {} } }
  return { ...state, jobs, ...new Function(...Object.keys(state), code + '\nreturn {runSearch,loadNextPage,isFetchingMore}')(...Object.values(state)) }
}
test('late featured and keyword responses cannot overwrite a newer search', async () => {
  const s = setup()
  const pending = ['', 'first', 'latest'].map(s.runSearch)
  s.jobs[2].resolve({ list: [3], pages: 2 })
  await pending[2]
  s.jobs[0].resolve([1])
  s.jobs[1].reject(Error('late'))
  await Promise.all(pending)
  assert.deepEqual(s.searchResults.value, [3])
  assert.equal(s.loadError.value, false)
})
test('old pagination cannot append results or reset a newer loading indicator', async () => {
  const s = setup()
  const stale = s.loadNextPage()
  const fresh = s.runSearch('next')
  s.jobs[1].resolve({list:[2],pages:2})
  await fresh
  const current = s.loadNextPage()
  s.jobs[0].resolve({list:[1]})
  await stale
  assert.equal(s.isFetchingMore.value, true)
  s.jobs[2].resolve({list:[3]})
  await current
  assert.deepEqual(s.searchResults.value,[2,3])
})
test('a failed page remains retryable and does not advance the cursor', async () => {
  const s = setup()
  const pending = s.loadNextPage()
  s.jobs[0].reject(Error('offline'))
  await pending
  assert.equal(s.loadMoreError.value,true)
  assert.equal(s.pageNum.value,1)
  assert.equal(s.isFetchingMore.value,false)
})
