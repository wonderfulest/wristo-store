<template>
  <main class="catalog-home">
    <HomePromotions />
    <HomeIntro />
    <HomeProductGrid
      @retry-initial="loadInitialProducts"
      :products="newProducts"
      :sort="sort"
      @update:sort="changeSort"
      :loading="loading"
      :error="loadError"
      :loading-more="loadingMore"
      :load-more-error="loadMoreError"
      :has-more="hasMore"
      :infinite-scroll-enabled="infiniteScrollEnabled"
      @load-more="enableInfiniteScroll"
      @retry="loadMore"
      @reach-end="loadMore"
    />
    <div class="storefront-container">
      <iframe
        class="promo-video"
        width="560"
        height="315"
        src="https://www.youtube.com/embed/uZKOr8cLSWs?si=djX_PwyZkiSNwc2d"
        title="Wristo | YouTube"
        loading="lazy"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
        referrerpolicy="strict-origin-when-cross-origin"
        allowfullscreen
      ></iframe>
    </div>
    <HomeHighlights />
    <PremiumSuiteCard class="premium-suite-section" />
    <AppDownloadDialog />
  </main>
</template>

<script lang="ts">
let lastCatalog: {
  device?: number
  position: number
  sort: 'latest' | 'popular'
  products: ProductBaseVO[]
  more: boolean
  infinite: boolean
} | undefined
</script>

<script setup lang="ts">
import { onBeforeRouteLeave } from 'vue-router'
import { selectedDevice } from '@/composables/selectedDevice'
import { useUserStore } from '@/store/user'
import { onMounted, ref, watch } from 'vue'
import { getHotProducts, getNewProducts } from '@/api/product'
import type { ProductBaseVO } from '@/types'
import PremiumSuiteCard from '@/components/PremiumSuiteCard.vue'
import AppDownloadDialog from '@/components/AppDownloadDialog.vue'
import HomeIntro from '@/views/home/components/HomeIntro.vue'
import HomeHighlights from '@/views/home/components/HomeHighlights.vue'
import HomePromotions from '@/views/home/components/HomePromotions.vue'
import HomeProductGrid from '@/views/home/components/HomeProductGrid.vue'

type CatalogSort = 'latest' | 'popular'
const sort = ref<CatalogSort>('popular')
let requestVersion = 0
const fetchProducts = (limit: number) =>
  sort.value === 'popular' ? getHotProducts(limit) : getNewProducts(limit)

const pageSize = 24
const newProducts = ref<ProductBaseVO[]>([])
const loading = ref(true)
const loadingMore = ref(false)
const loadError = ref(false)
const loadMoreError = ref(false)
const hasMore = ref(true)
const infiniteScrollEnabled = ref(false)

const loadInitialProducts = async () => {
  const version = ++requestVersion
  loading.value = true
  loadError.value = false
  try {
    const products = await fetchProducts(pageSize)
    if (version !== requestVersion) return
    newProducts.value = products
    hasMore.value = newProducts.value.length === pageSize
  } catch {
    if (version !== requestVersion) return
    loadError.value = true
  } finally {
    if (version === requestVersion) loading.value = false
  }
}

const loadMore = async () => {
  if (loading.value || loadingMore.value || !hasMore.value) return

  const version = requestVersion
  loadingMore.value = true
  loadMoreError.value = false
  const requestedLimit = newProducts.value.length + pageSize
  try {
    const products = await fetchProducts(requestedLimit)
    if (version !== requestVersion) return
    newProducts.value = Array.from(new Map(products.map((product) => [product.appId, product])).values())
    hasMore.value = products.length === requestedLimit
  } catch {
    if (version !== requestVersion) return
    loadMoreError.value = true
  } finally {
    if (version === requestVersion) loadingMore.value = false
  }
}

const resetCatalog = () => {
  newProducts.value = []
  loadingMore.value = false
  loadMoreError.value = false
  hasMore.value = true
  infiniteScrollEnabled.value = false
  void loadInitialProducts()
}

const changeSort = (value: CatalogSort) => {
  if (sort.value === value) return
  sort.value = value
  resetCatalog()
}

const user = useUserStore()
const deviceId = () => selectedDevice.value?.id ?? user.userInfo?.device?.id
watch(deviceId, resetCatalog)

const enableInfiniteScroll = () => {
  infiniteScrollEnabled.value = true
  void loadMore()
}

// Restore the list before the router applies the history entry's scroll offset.
const position = history.state?.position
if (lastCatalog && lastCatalog.position === position && lastCatalog.device === deviceId()) {
  sort.value = lastCatalog.sort
  newProducts.value = lastCatalog.products
  hasMore.value = lastCatalog.more
  infiniteScrollEnabled.value = lastCatalog.infinite
  loading.value = false
}
onBeforeRouteLeave(() => {
  if (typeof position !== 'number' || !newProducts.value.length) return
  lastCatalog = {
    position, device: deviceId(), sort: sort.value, products: newProducts.value,
    more: hasMore.value, infinite: infiniteScrollEnabled.value,
  }
})
onMounted(() => { if (loading.value) void loadInitialProducts() })
</script>

<style scoped>
.catalog-home {
  --home-content-width: 1200px;
  --home-gutter: clamp(16px, 3.3vw, 48px);
  min-height: 100%;
  overflow: hidden;
  background: #f7f8f5;
}

/* One content edge for promotions, search and the catalog. */
.catalog-home :deep(.storefront-container) {
  width: min(var(--home-content-width), calc(100% - var(--home-gutter) * 2));
  padding-inline: 0;
}
.catalog-home :deep(.catalog-intro) { padding-top: 28px; }
.catalog-home :deep(.catalog-intro__search) {
  min-height: 112px;
  border: 1px solid var(--color-line);
  border-radius: 20px;
  background: var(--color-surface);
}
.catalog-home :deep(.catalog-intro__search .search-bar-outer) {
  margin-block: 24px;
  padding-inline: 24px;
}
.catalog-home :deep(.catalog-intro__search .search-bar-inner) {
  width: 100%;
  max-width: none;
  min-width: 0;
  min-height: 60px;
  padding: 7px 8px 7px 18px;
  border-radius: 12px;
  border-color: #dce3d4;
  background: #f7f8f5;
  box-shadow: none;
  transition: border-color 180ms ease, box-shadow 180ms ease;
}
.catalog-home :deep(.catalog-intro__search .search-bar-inner:focus-within) {
  border-color: #6f8752;
  box-shadow: 0 0 0 3px rgb(111 135 82 / 12%);
}
.catalog-home :deep(.catalog-intro__search .search-icon) {
  width: 24px;
  height: 24px;
  color: #5f7650;
  margin-right: 12px;
}
.catalog-home :deep(.catalog-intro__search .search-bar-input .el-input__inner) {
  font-size: 16px;
  font-weight: 400;
}
.catalog-home :deep(.catalog-intro__search .search-bar-input .el-input__inner::placeholder) {
  font-size: 14px;
  color: #677360 !important;
}
.catalog-home :deep(.catalog-intro__search .search-submit-btn) {
  border-radius: 8px;
  background: #294c3b;
  font-size: 14px;
  font-weight: 600;
}
.catalog-home :deep(.catalog-intro__search .search-submit-btn:hover:not(:disabled)) {
  background: #183a28;
  transform: none;
}
.catalog-home :deep(.catalog-intro__search .search-submit-btn:disabled) {
  background: #e4e9df;
  color: #66745e;
  opacity: 1;
}
.catalog-home :deep(.catalog-intro__search .search-submit-btn:focus-visible) {
  outline: 2px solid #294c3b;
  outline-offset: 3px;
}
.catalog-home :deep(.discovery-entry) { padding-top: 24px; padding-bottom: 0; }
.catalog-home :deep(.catalog-products) { padding-block: 20px; }

.promo-video {
  display: block;
  width: min(100%, 960px);
  height: auto;
  aspect-ratio: 16 / 9;
  margin: 32px auto 0;
  border: 0;
  border-radius: 16px;
  background: #111;
}

.premium-suite-section {
  width: min(var(--home-content-width), calc(100% - var(--home-gutter) * 2));
  margin: 32px auto 64px;
}
@media (max-width: 768px) {
  .premium-suite-section {
    margin: 24px auto 40px;
  }
}

@media (max-width: 600px) {
  .catalog-home { --home-gutter: 16px; }
  .catalog-home :deep(.catalog-intro) { padding-top: 12px; }
  .catalog-home :deep(.catalog-intro__search) { min-height: 0; background:transparent; border:0; }
  .catalog-home :deep(.catalog-intro__search .search-bar-outer) { margin:0; padding:0; }
  .catalog-home :deep(.discovery-entry) { padding-top: 12px; }
  .catalog-home :deep(.catalog-products) { padding-block: 8px; }
}
</style>
