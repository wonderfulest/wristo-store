import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { transform } from 'esbuild'
import { ref } from 'vue'

const source = readFileSync(new URL('../src/views/home/Home.vue', import.meta.url), 'utf8')
const script = source.match(/<script setup lang="ts">([\s\S]*?)<\/script>/)[1].replace(/^import .*$/gm, '')
const { code } = await transform(script + '\nreturn { sort, newProducts, loading, loadMoreError, infiniteScrollEnabled, loadInitialProducts, changeSort, loadMore, enableInfiniteScroll }', { loader: 'ts' })

test('catalog switches API, resets pagination and ignores stale responses', async () => {
  const requests = []
  const fetch = kind => limit => new Promise((resolve, reject) => requests.push({ kind, limit, resolve, reject }))
  const state = new Function('ref', 'onMounted', 'getNewProducts', 'getHotProducts', 'history', 'onBeforeRouteLeave', 'lastCatalog', 'watch', 'useUserStore', 'selectedDevice', code)(ref, () => {}, fetch('latest'), fetch('popular'), {state:{position: 1}}, () => {}, undefined, () => {}, () => ({}), ref(null))
  const initial = state.loadInitialProducts()
  assert.equal(requests[0].kind, 'popular')
  state.changeSort('latest')
  assert.equal(requests[1].kind, 'latest')
  requests[1].resolve(Array.from({length: 24}, (_, appId) => ({appId})))
  await Promise.resolve()
  requests[0].resolve([{appId: 999}])
  await initial
  assert.equal(state.newProducts.value.length, 24)
  state.enableInfiniteScroll()
  assert.equal(requests[2].kind, 'latest')
  assert.equal(requests[2].limit, 48)
  state.changeSort('popular')
  assert.equal(state.infiniteScrollEnabled.value, false)
  assert.equal(requests[3].limit, 24)
  requests[2].reject(new Error('old request failed'))
  await Promise.resolve()
  assert.equal(state.loadMoreError.value, false)
  assert.equal(state.loading.value, true)
  requests[3].resolve([{appId: 101}])
  await Promise.resolve()
  assert.equal(state.loading.value, false)
  assert.deepEqual(state.newProducts.value, [{appId: 101}])
})

test('back navigation restores the catalog only for the same device and history entry', () => {
  const create = new Function('ref', 'onMounted', 'history', 'onBeforeRouteLeave', 'lastCatalog',
    'watch', 'useUserStore', 'selectedDevice', code)
  const snapshot = { position: 2, device: 142, products: [{ appId: 5 }], sort: 'latest', more: true, infinite: true }
  const restore = (position, id) => create(ref, () => {}, { state: { position } }, () => {}, snapshot,
    () => {}, () => ({}), ref({ id }))
  const restored = restore(2, 142)
  assert.equal(restored.sort.value, 'latest')
  assert.equal(restored.infiniteScrollEnabled.value, true)
  assert.deepEqual(restored.newProducts.value, snapshot.products)
  assert.equal(restore(2, 123).loading.value, true)
  assert.equal(restore(3, 142).loading.value, true)
})
