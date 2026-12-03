<script setup lang="ts">
import { nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import type { ProductBaseVO } from '@/types'
import { getMerchantAppsPage } from '@/api/merchant'
import { useLocaleStore } from '@/store/locale'
import { addLocaleToPath } from '@/store/locale'
import { getProductImageUrl } from '@/utils/productImage'
import { useI18n } from '@/i18n'

const props = defineProps<{ appId: number; ownerId: number }>()
const router = useRouter()
const localeStore = useLocaleStore()
const { t } = useI18n()
const items = ref<ProductBaseVO[]>([])
const loading = ref(false)
const failed = ref(false)
const pageNum = ref(1)
const hasMore = ref(true)
const sentinel = ref<HTMLElement | null>(null)
let observer: IntersectionObserver | null = null
let revision = 0

const load = async () => {
  if (loading.value || !hasMore.value) return
  const request = revision
  loading.value = true
  failed.value = false
  try {
    const page = await getMerchantAppsPage({
      userId: props.ownerId,
      pageNum: pageNum.value,
      pageSize: 12,
    })
    if (request !== revision) return
    const next = page.list || []
    const existing = new Set(items.value.map((item) => item.appId))
    for (const item of next) {
      if (item.appId !== props.appId && !existing.has(item.appId)) {
        items.value.push(item)
        existing.add(item.appId)
      }
    }
    hasMore.value = pageNum.value < page.pages
    pageNum.value += 1
  } catch {
    if (request === revision) failed.value = true
  } finally {
    if (request === revision) loading.value = false
  }
}

const observe = async () => {
  await nextTick()
  observer?.disconnect()
  if (!sentinel.value || typeof IntersectionObserver === 'undefined') return
  observer = new IntersectionObserver((entries) => {
    if (entries.some((entry) => entry.isIntersecting)) void load()
  }, { rootMargin: '500px' })
  observer.observe(sentinel.value)
}

const openProduct = async (item: ProductBaseVO) => {
  await router.push(addLocaleToPath(`/app/${item.appId}`, localeStore.currentLocale))
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

watch(() => [props.appId, props.ownerId], async () => {
  revision += 1
  loading.value = false
  items.value = []
  pageNum.value = 1
  hasMore.value = true
  await load()
  await observe()
}, { immediate: true })

onBeforeUnmount(() => { revision += 1; observer?.disconnect() })
</script>

<template>
  <section v-if="loading || failed || items.length" class="designer-products" aria-labelledby="designer-products-title">
    <header>
      <h2 id="designer-products-title">{{ t('recommendations.designerTitle') }}</h2>
    </header>
    <div class="designer-products-grid">
      <article v-for="item in items" :key="item.appId" class="designer-product-card">
        <button type="button" class="designer-product-open" @click="openProduct(item)">
          <img :src="getProductImageUrl(item)" :alt="item.name" loading="lazy" />
          <span class="designer-product-copy"><strong>{{ item.name }}</strong><span v-if="typeof item.price === 'number' && Number.isFinite(item.price)">${{ item.price.toFixed(2) }}</span></span>
        </button>
      </article>
    </div>
    <button v-if="failed" type="button" class="designer-products-retry" @click="load">{{ t('recommendations.retry') }}</button>
    <div ref="sentinel" class="designer-products-sentinel" aria-hidden="true"></div>
  </section>
</template>

<style scoped>
.designer-products { width: min(100%, 980px); margin: 24px auto 0; padding: 0 12px 80px; }
.designer-products header p { margin: 0; color: var(--color-brand-strong); font-weight: 800; }
.designer-products h2 { margin: 4px 0 16px; color: var(--color-ink); font-size: clamp(1.5rem, 6vw, 2.2rem); }
.designer-products-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
.designer-product-card { position: relative; min-width: 0; overflow: hidden; border: 1px solid var(--color-line); border-radius: 20px; background: #fff; }
.designer-product-open { width: 100%; padding: 0; border: 0; color: inherit; text-align: left; background: none; cursor: pointer; }
.designer-product-open img { display: block; width: 100%; aspect-ratio: 1; border-radius: 50%; object-fit: cover; background: var(--color-stage); }
.designer-product-copy { display: flex; flex-direction: column; gap: 3px; padding: 10px 12px 12px; }
.designer-product-copy strong { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.designer-product-copy span { color: var(--color-stage-muted); font-weight: 750; }
.designer-products-retry { min-height: 44px; margin-top: 16px; }
.designer-products-sentinel { height: 1px; }
@media (min-width: 760px) { .designer-products-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 18px; } }
</style>
