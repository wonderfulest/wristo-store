import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { transform } from 'esbuild'
import { ref, reactive, watch, nextTick } from 'vue'

const source = readFileSync(new URL('../src/views/home/components/HomeProductGrid.vue', import.meta.url), 'utf8')
const script = source.match(/<script setup lang="ts">([\s\S]*?)<\/script>/)[1].replace(/^import .*$/gm, '')
const { code } = await transform(script + '\nreturn { productGrid, categoryDialogVisible, loadMoreSentinel }', { loader: 'ts' })

 test('prompts at visible 120-item boundaries, not prefetch, and resets for a new sort', async () => {
  const props = reactive({ sort: 'popular', products: [], loading: false, hasMore: true, infiniteScrollEnabled: true })
  const observers = []
  const emitted = []
  const cleanups = []
  class Observer {
    constructor(callback, options) { this.callback = callback; this.options = options; observers.push(this) }
    observe(target) { this.target = target; this.connected = true }
    disconnect() { this.connected = false }
  }
  const state = new Function('ref', 'watch', 'nextTick', 'onBeforeUnmount', 'defineProps', 'defineEmits', 'useI18n', 'IntersectionObserver', 'useUserStore', 'selectedDevice', 'getSeries', code)(
    ref, watch, nextTick, fn => cleanups.push(fn), () => props, () => (...args) => emitted.push(args), () => ({ t: key => key, locale: ref("en") }), Observer, () => ({}), ref(null), async () => [],
  )
  state.productGrid.value = { querySelector(selector) {
    const position = Number(selector.match(/"(\d+)"/)[1])
    return props.products.length >= position ? { position } : null
  } }
  state.loadMoreSentinel.value = { sentinel: true }
  const settle = async () => { await nextTick(); await nextTick() }
  const load = async count => { props.products = Array.from({ length: count }, (_, appId) => ({ appId })); await settle() }
  const boundary = () => observers.findLast(observer => observer.connected && observer.target?.position)
  await load(119)
  assert.equal(boundary(), undefined)
  await load(144)
  assert.equal(state.categoryDialogVisible.value, false, 'prefetch must not open the dialog')
  assert.equal(boundary().target.position, 120)
  assert.deepEqual(boundary().options, { threshold: 0.01 })
  boundary().callback([{ isIntersecting: false }])
  assert.equal(state.categoryDialogVisible.value, false)
  const first = boundary()
  first.callback([{ isIntersecting: true }])
  await settle()
  assert.equal(state.categoryDialogVisible.value, true)
  assert.equal(first.connected, false)
  assert.equal(observers.some(observer => observer.connected && observer.target?.sentinel), false)
  state.categoryDialogVisible.value = false
  await settle()
  assert.equal(boundary(), undefined, 'scrolling back to 120 must not prompt again')
  await load(240)
  assert.equal(boundary().target.position, 240)
  boundary().callback([{ isIntersecting: true }])
  await settle()
  assert.equal(state.categoryDialogVisible.value, true)
  state.categoryDialogVisible.value = false
  await load(360)
  assert.equal(boundary().target.position, 360)
  props.sort = 'latest'
  props.products = []
  await settle()
  await load(120)
  assert.equal(boundary().target.position, 120)
  cleanups.forEach(fn => fn())
  assert.equal(observers.some(observer => observer.connected), false)
})

const dialogSource = readFileSync(new URL('../src/views/home/components/HomeCategoryDialog.vue', import.meta.url), 'utf8')
const dialogScript = dialogSource.match(/<script setup lang="ts">([\s\S]*?)<\/script>/)[1].replace(/^import .*$/gm, '')
const { code: dialogCode } = await transform(dialogScript + '\nreturn { categories, failed, loading, loadCategories }', { loader: 'ts' })

test('category loading supports retry, excludes hidden categories, and reuses successful results', async () => {
  let attempts = 0
  const state = new Function('ref', 'defineModel', 'useI18n', 'useLocaleStore', 'getSeries', dialogCode)(
    ref, () => ref(false), () => ({ t: key => key }), () => ({ currentLocale: 'en' }), async () => {
      if (++attempts === 1) throw new Error('offline')
      return [{ id: 1, slug: 'minimal', isActive: 1 }, { id: 2, slug: 'hidden', isActive: 0 }, { id: 3, slug: '' }, { id: 4, slug: 'whole', isActive: 1 }]
    },
  )
  await state.loadCategories()
  assert.equal(state.failed.value, true)
  assert.equal(state.loading.value, false)
  await state.loadCategories()
  assert.equal(state.failed.value, false)
  assert.deepEqual(state.categories.value.map(category => category.slug), ['minimal'])
  await state.loadCategories()
  assert.equal(attempts, 2)
})
