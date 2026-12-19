import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'
import { transform } from 'esbuild'
import { ref, computed } from 'vue'

const source = await readFile(new URL('../src/views/admin/ShareImageManager.vue', import.meta.url), 'utf8')
const script = source.slice(source.indexOf('const products = ref'), source.indexOf('const getProductImage ='))
const { code } = await transform(script, { loader: 'ts' })

function setup(overrides) {
  const deps = {
    ref, computed, MAX_SHARE_IMAGES: 8, MAX_SHARE_IMAGE_FILE_SIZE_BYTES: 10_000_000,
    SUPPORTED_SHARE_IMAGE_TYPES: new Set(['image/png']),
    fetchProductShareImages: async id => [{ id }], ElMessage: { success() {} }, ...overrides,
  }
  return new Function(...Object.keys(deps), code + '\nreturn { selectProduct, shareImages, imagesLoading, handleDelete, handleUpload, pendingFiles, loadProducts, selectedProduct }')(...Object.values(deps))
}

test('late image result cannot replace another app, even after returning to the first app', async () => {
  const jobs = []
  const state = setup({ fetchProductShareImages: () => new Promise(resolve => jobs.push(resolve)) })
  const loads = [1, 2, 1].map(appId => state.selectProduct({ appId }))
  jobs[0]([{ id: 10 }])
  await loads[0]
  assert.equal(state.imagesLoading.value, true)
  jobs[2]([{ id: 11 }])
  jobs[1]([{ id: 20 }])
  await Promise.all(loads)
  assert.deepEqual(state.shareImages.value, [{ id: 11 }])
})

test('switching apps while confirming deletion cancels the write', async () => {
  let confirm
  const calls = []
  const state = setup({
    ElMessageBox: { confirm: () => new Promise(resolve => { confirm = resolve }) },
    deleteProductShareImage: (...args) => calls.push(args),
  })
  await state.selectProduct({ appId: 1 })
  const operation = state.handleDelete({ id: 1 })
  await state.selectProduct({ appId: 2 })
  confirm()
  await operation
  assert.deepEqual(calls, [])
})

test('late upload does not replace images or discard another app’s pending files', async () => {
  let finish
  const state = setup({ uploadProductShareImages: () => new Promise(resolve => { finish = resolve }) })
  await state.selectProduct({ appId: 1 })
  state.pendingFiles.value = [{ raw: { type: 'image/png', size: 100 } }]
  const upload = state.handleUpload()
  await state.selectProduct({ appId: 2 })
  state.pendingFiles.value = [{ name: 'second.png' }]
  finish([{ id: 10 }])
  await upload
  assert.deepEqual(state.shareImages.value, [{ id: 2 }])
  assert.equal(state.pendingFiles.value[0].name, 'second.png')
})

test('out-of-order search responses keep the newest result', async () => {
  const jobs = []
  const state = setup({ fetchAdminProductPage: () => new Promise(resolve => jobs.push(resolve)) })
  const first = state.loadProducts()
  const second = state.loadProducts()
  jobs[1]({ list: [{ appId: 2 }] })
  await second
  jobs[0]({ list: [] })
  await first
  assert.equal(state.selectedProduct.value.appId, 2)
})
