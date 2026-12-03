import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { transform } from 'esbuild'
import { ref } from 'vue'

const source = readFileSync(new URL('../src/components/storefront/DesignerProductsFeed.vue', import.meta.url), 'utf8')
const script = source.match(/<script setup lang="ts">([\s\S]*?)<\/script>/)[1].replace(/^import .*$/gm, '')
const { code } = await transform(script + '\nreturn { items, failed, hasMore, load }', { loader: 'ts' })
function setup(api) {
  const props = { appId: 233072, ownerId: 882 }
  let reset
  const state = new Function('ref', 'defineProps', 'useRouter', 'useLocaleStore', 'useI18n', 'watch', 'onBeforeUnmount', 'nextTick', 'getMerchantAppsPage', code)(ref, () => props, () => ({}), () => ({}), () => ({ t: x => x }), (_source, callback) => { reset = callback }, () => {}, async () => {}, api)
  return { props, state, reset: () => reset() }
}
test('loads only the requested designer, excludes current app and deduplicates pages', async () => {
  const calls = []
  const { state } = setup(async query => {
    calls.push(query)
    return { pages: 2, list: query.pageNum === 1 ? [{ appId: 233072 }, { appId: 1 }] : [{ appId: 1 }, { appId: 2 }] }
  })
  await state.load()
  await state.load()
  await state.load()
  assert.deepEqual(calls, [1, 2].map(pageNum => ({ userId: 882, pageNum, pageSize: 12 })))
  assert.deepEqual(state.items.value.map(x => x.appId), [1, 2])
})
test('ignores a previous designer response after navigating to another designer', async () => {
  const requests = []
  const { props, state, reset } = setup(query => new Promise(resolve => requests.push({ query, resolve })))
  const first = reset()
  props.ownerId = 999
  props.appId = 3
  const second = reset()
  requests[1].resolve({ pages: 1, list: [{ appId: 4 }] })
  await second
  requests[0].resolve({ pages: 1, list: [{ appId: 1 }] })
  await first
  assert.equal(requests[1].query.userId, 999)
  assert.deepEqual(state.items.value.map(x => x.appId), [4])
})
test('retries the failed page without skipping it', async () => {
  let attempts = 0
  const { state } = setup(async query => {
    assert.equal(query.pageNum, 1)
    if (++attempts === 1) throw Error('network')
    return { pages: 0, list: [] }
  })
  await state.load()
  assert.equal(state.failed.value, true)
  await state.load()
  assert.equal(state.failed.value, false)
  assert.equal(state.hasMore.value, false)
})
