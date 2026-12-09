<template>
  <section class="catalog-products" :aria-label="t('home.catalogTabs')">
    <div class="storefront-container">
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
        <HomeVideoDialog />
      </div>
      <div id="catalog-products-panel" role="tabpanel" :aria-labelledby="`catalog-tab-${sort}`" :aria-busy="loading" tabindex="0">
        <ProductGridSkeleton v-if="loading" :count="8" class="catalog-products__grid" />
        <div v-else-if="error" class="catalog-products__state" role="status">
          <strong>{{ t('home.catalogErrorTitle') }}</strong>
          <span>{{ t('home.sectionUnavailable') }}</span>
        </div>
        <div v-else-if="products.length" ref="productGrid" class="catalog-products__grid">
          <div v-for="(product, index) in products" :key="product.appId" :data-browse-position="index + 1">
            <ProductCard :product="product" />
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
    <HomeCategoryDialog v-model="categoryDialogVisible" />
  </section>
</template>

<script setup lang="ts">
import { nextTick, onBeforeUnmount, ref, watch } from 'vue'
import type { ProductBaseVO } from '@/types'
import { useI18n } from '@/i18n'
import ProductCard from '@/components/ProductCard.vue'
import HomeVideoDialog from './HomeVideoDialog.vue'
import HomeCategoryDialog from './HomeCategoryDialog.vue'
import ProductGridSkeleton from '@/components/storefront/ProductGridSkeleton.vue'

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
  (event: 'reach-end'): void
}>()
const { t } = useI18n()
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

watch(() => [props.infiniteScrollEnabled, props.hasMore, props.loadingMore, props.loadMoreError, categoryDialogVisible.value], observeSentinel, { flush: 'post' })
onBeforeUnmount(() => observer?.disconnect())
</script>

<style scoped>
.catalog-products { padding: clamp(28px, 5vw, 64px) 0; background: #f7f8f5; }
.catalog-products__toolbar { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
.catalog-products__tabs { display: flex; gap: 28px; }
.catalog-products__tab { position: relative; padding: 0 0 12px; border: 0; background: transparent; color: var(--color-muted); font-family: var(--font-display); font-size: clamp(1.5rem, 2.2vw, 2rem); font-weight: 600; line-height: 1.15; cursor: pointer; }
.catalog-products__tab[aria-selected="true"] { color: var(--color-ink); }
.catalog-products__tab[aria-selected="true"]::after { content: ''; position: absolute; bottom: 0; left: 0; width: 28px; height: 3px; border-radius: 2px; background: currentColor; }
.catalog-products__tab:focus-visible { outline: 2px solid var(--color-ink); outline-offset: 4px; }
.catalog-products__grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: clamp(16px, 2vw, 28px); margin-top: 18px; }
.catalog-products__state { display: grid; gap: 6px; margin-top: 30px; padding: 34px; border: 1px solid var(--color-line); color: var(--color-muted); background: var(--color-surface); }
.catalog-products__state strong { color: var(--color-ink); font-size: 1.1rem; }
.catalog-products__more { display: flex; min-height: 72px; align-items: center; justify-content: center; padding-top: 28px; }
.catalog-products__more-button { min-width: 132px; min-height: 44px; padding: 10px 24px; border: 1px solid var(--color-ink); border-radius: 999px; color: var(--color-surface); background: var(--color-ink); font: inherit; font-weight: 700; cursor: pointer; }
.catalog-products__more-button:hover { opacity: 0.86; }
.catalog-products__more-button:focus-visible { outline: none; box-shadow: var(--focus-ring); }
.catalog-products__more-status { color: var(--color-muted); font-size: 0.92rem; }
.catalog-products__sentinel { width: 100%; height: 1px; }
@media (max-width: 1024px) { .catalog-products__grid { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
@media (max-width: 760px) { .catalog-products__grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
@media (max-width: 480px) { .catalog-products__grid { grid-template-columns: 1fr; } }
@media (max-width: 600px) {
  .catalog-products__toolbar { gap: 8px; }
  .catalog-products__tabs { gap: 16px; flex-shrink: 0; }
}
</style>
