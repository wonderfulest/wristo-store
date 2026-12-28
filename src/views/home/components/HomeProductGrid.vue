<template>
  <section class="catalog-products" :aria-label="t('home.catalogTabs')">
    <div class="storefront-container">
      <div class="catalog-shortcuts">
        <button type="button" @click="categoryDialogVisible = true">{{ t('nav.categories') }}</button>
        <WatchLibrary />
        <button class="device-shortcut" type="button" @click="chooseDevice = true">
          {{ selectedDevice?.displayName || user.userInfo?.device?.displayName || t('device.select') }}
        </button>
      </div>
      <DeviceSelector v-model="chooseDevice" />
      <nav v-if="picks.length" class="device-picks" :aria-label="t('nav.categories')">
        <RouterLink v-for="item in picks" :key="item.id"
          :to="addLocaleToPath(item.slug.startsWith('pick-tag-')
            ? '/explore/tag/' + encodeURIComponent(item.tagSlug!)
            : '/categories/' + encodeURIComponent(item.slug), locale)">{{ item.name }}</RouterLink>
      </nav>
      <section v-if="daily.length" style="margin-bottom: 24px">
        <h2>{{ t('discover.personal') }}</h2>
        <p v-if="daily.some(card => card.visualPreference)" class="preference-help">
          {{ locale.startsWith('zh') ? '选择喜欢或不喜欢，下次打开首页时会优先推荐你喜欢的风格。再次点击可撤销。'
            : 'Your choices shape the order of your next picks. Tap again to undo.' }}
        </p>
        <div class="catalog-products__grid">
          <div v-for="product in daily" :key="product.appId" :class="{ 'with-feedback': product.visualPreference && user.token }">
            <ProductCard showcase :product="product" />
            <FacePreference v-if="product.visualPreference && user.token" :product="product" />
          </div>
        </div>
      </section>
      <div class="catalog-products__toolbar">
        <div class="catalog-products__tabs" role="tablist" :aria-label="t('home.catalogTabs')">
          <button
            v-for="option in sortOptions"
            :id="`catalog-tab-${option}`"
            :key="option"
            type="button"
            role="tab"
            class="catalog-products__tab"
            :aria-selected="sort === option"
            aria-controls="catalog-products-panel"
            :tabindex="sort === option ? 0 : -1"
            @click="emit('update:sort', option)"
            @keydown="onTabKeydown($event, option)"
          >{{ t(option === 'latest' ? 'home.catalogLatest' : 'home.catalogPopular') }}</button>
        </div>
        <div class="explore-links">
          <RouterLink :to="{ path: addLocaleToPath('/explore', locale), query: { view: 'personal' } }">{{ t('discover.personal') }}</RouterLink>
          <RouterLink :to="addLocaleToPath('/explore', locale)">{{ t('discover.filters') }}</RouterLink>
        </div>
      </div>
      <div id="catalog-products-panel" role="tabpanel" :aria-labelledby="`catalog-tab-${sort}`" :aria-busy="loading" tabindex="0">
        <ProductGridSkeleton v-if="loading" :count="6" class="catalog-products__grid" />
        <div v-else-if="error" class="catalog-products__state" role="status">
          <strong>{{ t('home.catalogErrorTitle') }}</strong>
          <span>{{ t('home.sectionUnavailable') }}</span>
          <button type="button" class="catalog-products__more-button" @click="emit('retry-initial')">{{ t('home.loadMoreRetry') }}</button>
        </div>
        <div v-else-if="products.length" ref="productGrid" class="catalog-products__grid">
          <div v-for="(product, index) in products" :key="product.appId" :data-browse-position="index + 1">
            <ProductCard showcase :product="product" />
          </div>
        </div>
        <div v-else class="catalog-products__state" role="status">
          <strong>{{ t('home.catalogEmptyTitle') }}</strong>
          <span>{{ t('home.catalogEmptyDescription') }}</span>
        </div>
        <div v-if="products.length" class="catalog-products__more">
          <button
            v-if="hasMore && !infiniteScrollEnabled"
            type="button"
            class="catalog-products__more-button"
            @click="$emit('load-more')"
          >
            {{ t('home.loadMore') }}
          </button>
          <button
            v-else-if="loadMoreError"
            type="button"
            class="catalog-products__more-button"
            @click="$emit('retry')"
          >
            {{ t('home.loadMoreRetry') }}
          </button>
          <span v-else-if="loadingMore" class="catalog-products__more-status" role="status">
            {{ t('home.loadingMore') }}
          </span>
          <span v-else-if="!hasMore" class="catalog-products__more-status">
            {{ t('home.noMoreProducts') }}
          </span>
          <div v-if="infiniteScrollEnabled && hasMore" ref="loadMoreSentinel" class="catalog-products__sentinel" aria-hidden="true"></div>
        </div>
      </div>
    </div>
    <div class="storefront-container"><HomeVideoDialog /></div>
    <HomeCategoryDialog :key="selectedDevice?.id ?? user.userInfo?.device?.id" v-model="categoryDialogVisible" />
  </section>
</template>

<script setup lang="ts">
import { nextTick, onBeforeUnmount, ref, watch } from 'vue'
import type { ProductBaseVO } from '@/types'
import { addLocaleToPath } from '@/store/locale'
import { useI18n } from '@/i18n'
import WatchLibrary from '@/components/WatchLibrary.vue'
import DeviceSelector from '@/components/DeviceSelector.vue'
import { selectedDevice } from '@/composables/selectedDevice'
import { useUserStore } from '@/store/user'
import ProductCard from '@/components/ProductCard.vue'
import HomeVideoDialog from './HomeVideoDialog.vue'
import HomeCategoryDialog from './HomeCategoryDialog.vue'
import ProductGridSkeleton from '@/components/storefront/ProductGridSkeleton.vue'
import FacePreference from '@/components/storefront/FacePreference.vue'
import { homeRecommendations, type DailyFace } from '@/api/visual'

const props = defineProps<{
  sort: 'latest' | 'popular'
  products: ProductBaseVO[]
  loading?: boolean
  error?: boolean
  loadingMore?: boolean
  loadMoreError?: boolean
  hasMore?: boolean
  infiniteScrollEnabled?: boolean
}>()
const emit = defineEmits<{
  (event: 'update:sort', value: 'latest' | 'popular'): void
  (event: 'load-more'): void
  (event: 'retry'): void
  (event: 'retry-initial'): void
  (event: 'reach-end'): void
}>()
const { t, locale } = useI18n()
const chooseDevice = ref(false)
const user = useUserStore()
const daily = ref<DailyFace[]>([])
watch([() => selectedDevice.value?.id ?? user.userInfo?.device?.id ?? 0, () => user.token], async ([device, token], _, cleanup) => {
  daily.value = []
  const controller = new AbortController()
  cleanup(() => controller.abort())
  try {
    const cohort = localStorage.getItem('home-v2-cohort') || crypto.randomUUID()
    localStorage.setItem('home-v2-cohort', cohort)
    const result = await homeRecommendations(device, cohort, token, controller.signal)
    if (!result.enabled || controller.signal.aborted) return
    const cards = result.sections?.flatMap(section => section.products) ?? []
    daily.value = [...new Map(cards.map(card => [card.appId, card])).values()]
  } catch {
    // Keep the regular catalog available when daily recommendations are unavailable.
  }
}, { immediate: true })

import { getSeries } from '@/api/product'
import type { Series } from '@/types'
const picks = ref<Series[]>([])
watch(() => [selectedDevice.value?.id ?? user.userInfo?.device?.id, locale.value], async (_, __, cleanup) => {
  let active = true
  cleanup(() => { active = false })
  picks.value = []
  try {
    const list = (await getSeries(true)).filter(item => item.slug && item.slug !== 'whole' && item.isActive !== 0 && item.appCount !== 0)
    const recommended = list.filter(item => item.recommended)
    if (active) picks.value = recommended.length ? recommended : list.slice(0, 8)
  } catch { /* The full category browser remains available. */ }
}, { immediate: true })
const sortOptions = ['latest', 'popular'] as const
const onTabKeydown = (event: KeyboardEvent, current: typeof sortOptions[number]) => {
  if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return
  event.preventDefault()
  const target = event.key === 'Home' ? 'latest' : event.key === 'End' ? 'popular' : current === 'latest' ? 'popular' : 'latest'
  emit('update:sort', target)
  document.getElementById(`catalog-tab-${target}`)?.focus()
}
const productGrid = ref<HTMLElement | null>(null)
const categoryDialogVisible = ref(false)
let nextCategoryPosition = 120
let categoryObserver: IntersectionObserver | null = null

const observeCategoryPosition = async () => {
  categoryObserver?.disconnect()
  categoryObserver = null
  if (categoryDialogVisible.value || props.loading) return
  await nextTick()
  const target = productGrid.value?.querySelector(`[data-browse-position="${nextCategoryPosition}"]`)
  if (!target) return
  categoryObserver = new IntersectionObserver((entries) => {
    if (!entries.some(entry => entry.isIntersecting) || categoryDialogVisible.value) return
    nextCategoryPosition += 120
    categoryDialogVisible.value = true
    categoryObserver?.disconnect()
  }, { threshold: 0.01 })
  categoryObserver.observe(target)
}

watch(() => props.sort, () => {
  nextCategoryPosition = 120
  categoryDialogVisible.value = false
})
watch(() => [props.products, props.loading, categoryDialogVisible.value], observeCategoryPosition, { flush: 'post', immediate: true })
onBeforeUnmount(() => categoryObserver?.disconnect())

const loadMoreSentinel = ref<HTMLElement | null>(null)
let observer: IntersectionObserver | null = null

const observeSentinel = async () => {
  observer?.disconnect()
  observer = null
  if (!props.infiniteScrollEnabled || !props.hasMore || categoryDialogVisible.value) return

  await nextTick()
  if (!loadMoreSentinel.value) return
  observer = new IntersectionObserver(([entry]) => {
    if (entry?.isIntersecting && !props.loadingMore && !props.loadMoreError && !categoryDialogVisible.value) emit('reach-end')
  }, { rootMargin: '320px 0px' })
  observer.observe(loadMoreSentinel.value)
}

watch(() => [props.infiniteScrollEnabled, props.hasMore, props.loadingMore, props.loadMoreError, categoryDialogVisible.value], observeSentinel, { flush: 'post', immediate: true })
onBeforeUnmount(() => observer?.disconnect())
</script>

<style scoped>
.device-picks { display:flex; gap:8px; overflow-x:auto; padding:4px 0 16px; }
.device-picks a { flex:none; color:var(--color-ink); border:1px solid var(--color-line); padding:10px 16px; border-radius:24px; font-size:14px; text-decoration:none; }
.device-picks a:hover, .device-picks a:focus-visible { background:#225343; color:white; }
.catalog-products { padding: clamp(28px, 5vw, 64px) 0; background: #f7f8f5; }
.catalog-products__toolbar { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
.catalog-products__tabs { display: flex; gap: 28px; }
.catalog-products__tab { position: relative; padding: 0 0 12px; border: 0; background: transparent; color: var(--color-muted); font-family: var(--font-display); font-size: clamp(1.5rem, 2.2vw, 2rem); font-weight: 600; line-height: 1.15; cursor: pointer; }
.catalog-products__tab[aria-selected="true"] { color: var(--color-ink); }
.catalog-products__tab[aria-selected="true"]::after { content: ''; position: absolute; bottom: 0; left: 0; width: 28px; height: 3px; border-radius: 2px; background: currentColor; }
.catalog-products__tab:focus-visible { outline: 2px solid var(--color-ink); outline-offset: 4px; }
.preference-help { color: var(--color-muted); line-height: 1.45; font-size: .92rem; margin: 6px 0; }
.with-feedback { display: flex; flex-direction: column; min-width: 0; }
.with-feedback :deep(.product-card.showcase) { flex: 1; height: auto; }
.catalog-products__grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: clamp(16px, 2vw, 28px); margin-top: 18px; }
.catalog-products__state { display: grid; gap: 6px; margin-top: 30px; padding: 34px; border: 1px solid var(--color-line); color: var(--color-muted); background: var(--color-surface); }
.catalog-products__state strong { color: var(--color-ink); font-size: 1.1rem; }
.catalog-products__more { display: flex; min-height: 72px; align-items: center; justify-content: center; padding-top: 28px; }
.catalog-products__more-button { min-width: 132px; min-height: 44px; padding: 10px 24px; border: 1px solid var(--color-ink); border-radius: 999px; color: var(--color-surface); background: var(--color-ink); font: inherit; font-weight: 700; cursor: pointer; }
.catalog-products__more-button:hover { opacity: 0.86; }
.catalog-products__more-button:focus-visible { outline: none; box-shadow: var(--focus-ring); }
.catalog-products__more-status { color: var(--color-muted); font-size: 0.92rem; }
.catalog-products__sentinel { width: 100%; height: 1px; }
@media (max-width: 760px) { .catalog-products__grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
@media (max-width: 480px) { .catalog-products__grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap:10px; } }
@media (max-width: 600px) {
  .catalog-products__toolbar { gap: 8px; }
  .catalog-products__tabs { gap: 16px; flex-shrink: 0; }
}
.catalog-shortcuts { display:flex; gap:14px; align-items:center; margin-bottom:12px; flex-wrap:wrap; white-space:nowrap; }
.catalog-shortcuts > button { font-weight:600; color:#294c3b; min-height:44px; background:none; border:0; cursor:pointer; padding:0 4px; }
.catalog-shortcuts > button:hover { text-decoration:underline; }
.device-shortcut { margin-left:auto; }
@media (max-width:600px) {
  .catalog-shortcuts { gap:0 6px; margin-bottom:6px; justify-content:space-between; }
  .catalog-shortcuts :deep(button) { font-size:13px; padding-inline:1px; }
  .catalog-shortcuts .device-shortcut { margin:0; max-width:100%; white-space:normal; }
  .catalog-shortcuts :deep(.shelves) { gap:8px; }
  .catalog-products__tab { font-size:19px; padding-bottom:8px; }
  .catalog-products__grid { margin-top:10px; }
}
.catalog-products__toolbar { flex-wrap:wrap; }
.explore-links { display:flex; gap:8px; align-items:center; }
.explore-links a { display:flex; align-items:center; min-height:44px; color:#264e3e; text-decoration:none; font-weight:650; font-size:14px; padding:0 8px; }
.explore-links a:last-child { border:1px solid #ccdace; border-radius:14px; }
.explore-links a:hover { background:#e8f0e8; border-radius:14px; }
</style>
