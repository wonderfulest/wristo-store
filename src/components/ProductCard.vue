<template>
  <article
    class="product-card"
    :class="{ 'has-admin-edit': canEditInStudio, showcase }"
    role="button"
    tabindex="0"
    :aria-label="productAriaLabel"
    @click="handleClick"
    @keydown.enter.self.prevent="handleClick"
    @keydown.space.self.prevent="handleClick"
  >
    <button
      v-if="canEditInStudio"
      type="button"
      class="studio-edit-button"
      title="Edit in Studio"
      aria-label="Edit in Studio"
      @click.stop="editInStudio"
    >
      <Icon icon="solar:pen-2-line-duotone" width="16" height="16" aria-hidden="true" />
    </button>
    <div
      v-if="hasPremiumAccess"
      class="product-activated-badge"
      :title="t('product.activated')"
      :aria-label="t('product.activated')"
    >
      <Icon icon="solar:star-bold" width="16" height="16" aria-hidden="true" />
    </div>
    <div v-if="!showcase && productBadges.length" class="product-badges" :aria-label="t('product.labelsAria')">
      <span
        v-for="badge in productBadges"
        :key="badge.labelKey"
        class="product-badge"
        :class="`is-${badge.kind}`"
      >
        {{ t(badge.labelKey) }}
      </span>
    </div>
    <div class="product-img-wrap">
      <HeroThumbnail v-if="showcase && productImageUrl" class="tint" :src="productImageUrl" alt="" />
      <SaveFace v-if="showcase && product?.appId" :product="product" />
      <HeroThumbnail
        v-if="productImageUrl"
        :src="productImageUrl"
        :alt="localized(product || {}).name"
        class="product-img"
      />
      <span v-else class="product-img-fallback">W</span>
    </div>
    <div class="product-info">
      <div class="product-main-row">
        <div class="product-name">{{ localized(product || {}).name }}</div>
      </div>
      <div v-if="product?.appId" class="face-tools">
        <span v-if="canBuyNow">${{ webFacePrice(product.price).toFixed(2) }}</span>
        <span v-if="showcase && product.price === 0">{{ t('product.badge.free') }}</span>
        <SaveFace v-if="!showcase" :product="product" />
        <button
          v-if="canBuyNow && !showcase"
          class="buy-now"
          type="button"
          :title="t('product.buyNow')"
          :aria-label="t('product.buyNow')"
          @click.stop="buyNow"
        >
          <svg class="buy-now-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M5.5 7.5h13l1 12a1 1 0 0 1-1 1h-13a1 1 0 0 1-1-1l1-12Z" />
            <path d="M9 8V6a3 3 0 0 1 6 0v2" />
          </svg>
        </button>
      </div>
      <div v-if="isAdmin" class="product-public-metrics" :aria-label="t('product.popularityAria')">
        <span v-if="product?.appId != null">ID: {{ product.appId }}</span>
        <span>
          <Icon icon="solar:download-minimalistic-line-duotone" width="16" height="16" aria-hidden="true" />
          {{ formatDisplayDownloadCount(product?.download) }}
        </span>
        <span>
          <Icon icon="solar:star-line-duotone" width="16" height="16" aria-hidden="true" />
          {{ formatProductRating(product?.averageRating, product?.score) }}
        </span>
      </div>
      <ProductAdminPanel
        v-if="isAdmin && resolvedMetrics"
        :product="product"
        :metrics="resolvedMetrics"
        :current-category-id="currentCategoryId"
        variant="card"
        @changed="refreshAfterAdminChange"
        @removed-from-current-category="handleRemovedFromCurrentCategory"
      />
    </div>
  </article>
</template>

<script setup lang="ts">
import HeroThumbnail from '@/components/HeroThumbnail.vue'
import { webFacePrice } from '@/utils/watchFacePrice'
import SaveFace from './SaveFace.vue'
import { useProductLocalization } from '@/composables/useProductLocalization'
const localized = useProductLocalization()
import { computed, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { Icon } from '@iconify/vue'
import { useUserStore } from '@/store/user'
import { addLocaleToPath, useLocaleStore } from '@/store/locale'
import { useI18n } from '@/i18n'
import { getProductImageUrl } from '@/utils/productImage'
import { resolveProductDisplayRating } from '@/utils/productRating'
import { useCountDisplay } from '@/composables/useCountDisplay'
import { hasPremiumEntitlement } from '@/utils/entitlements'
import { resolveProductBadges } from '@/utils/productBadges'
import { fetchAdminStoreMetricBatched, invalidateAdminStoreMetric } from '@/utils/adminStoreMetricsBatch'
import { openStudioDesign } from '@/utils/studio'
import ProductAdminPanel from '@/components/ProductAdminPanel.vue'
import type { ProductStoreMetricsVO } from '@/types'

const props = defineProps<{
  product: any
  showcase?: boolean
  adminMetrics?: ProductStoreMetricsVO | null
  currentCategoryId?: number | null
  showAdminEdit?: boolean
  hideFreeBadge?: boolean
}>()

const emit = defineEmits<{
  (event: 'adminChanged', appId: number): void
  (event: 'removedFromCurrentCategory', appId: number): void
}>()

const router = useRouter()
const userStore = useUserStore()
const localeStore = useLocaleStore()
const { t } = useI18n()
const { isAdmin, formatDisplayDownloadCount } = useCountDisplay()
const localMetrics = ref<ProductStoreMetricsVO | null>(null)

const productImageUrl = computed(() => getProductImageUrl(props.product))
const productBadges = computed(() =>
  resolveProductBadges(props.product).filter((badge) => !props.hideFreeBadge || badge.kind !== 'free'),
)
const productAriaLabel = computed(() => String(localized(props.product || {}).name || ''))
const hasPremiumAccess = computed(() => hasPremiumEntitlement(userStore.userInfo))
const canBuyNow = computed(() => !hasPremiumAccess.value && Number(props.product?.price || 0) > 0)
const resolvedMetrics = computed(() => props.adminMetrics || localMetrics.value)
const currentCategoryId = computed(() => props.currentCategoryId ?? null)
const canEditInStudio = computed(() => {
  const designId = String(props.product?.designId || '').trim()
  return Boolean(props.showAdminEdit && isAdmin.value && designId)
})

const handleClick = () => {
  if (props.product?.appId) {
    router.push(addLocaleToPath(`/app/${props.product.appId}`, localeStore.currentLocale))
  }
}

const editInStudio = () => {
  const designId = String(props.product?.designId || '').trim()
  if (!designId) return
  openStudioDesign(designId)
}

const buyNow = () => {
  if (!props.product?.appId) return
  router.push({
    path: addLocaleToPath('/purchase-options', localeStore.currentLocale),
    query: { appId: String(props.product.appId) },
  })
}

const formatDisplayRating = (value?: number | null) => {
  if (value == null) return '-'
  return Number(value).toFixed(1)
}

const formatProductRating = (averageRating?: number | null, score?: number | null) => {
  return formatDisplayRating(resolveProductDisplayRating(averageRating, score))
}

const loadLocalMetrics = async (force = false) => {
  if (!isAdmin.value || props.adminMetrics || !props.product?.appId) return
  try {
    localMetrics.value = await fetchAdminStoreMetricBatched(Number(props.product.appId), { force })
  } catch (error) {
    localMetrics.value = null
  }
}

const refreshAfterAdminChange = async () => {
  if (props.product?.appId) {
    invalidateAdminStoreMetric(Number(props.product.appId))
  }
  await loadLocalMetrics(true)
  if (props.product?.appId) {
    emit('adminChanged', Number(props.product.appId))
  }
}

const handleRemovedFromCurrentCategory = async (appId: number) => {
  emit('removedFromCurrentCategory', appId)
}

onMounted(loadLocalMetrics)

watch(() => [props.product?.appId, props.adminMetrics, isAdmin.value], () => {
  if (props.adminMetrics) {
    localMetrics.value = null
    return
  }
  loadLocalMetrics()
})
</script>

<style scoped>
.face-tools { display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; color:#275c49; font-size:14px; font-weight:650; }
.face-tools .save-face { margin-left:auto; }
.product-info { container-type:inline-size; }
@container (max-width: 135px) {
  .face-tools > span { width:100%; }
  .face-tools .save-face { margin:0; }
}

.product-card {
  position: relative;
  box-sizing: border-box;
  min-width: 0;
  background: var(--surface-raised);
  border-radius: 18px;
  overflow: visible;
  border: 1px solid rgba(15, 23, 42, 0.1);
  box-shadow: var(--shadow-sm);
  transition: transform 220ms ease, box-shadow 220ms ease, border-color 220ms ease;
  cursor: pointer;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  grid-template-rows: auto 1fr;
  height: 100%;
  width: 100%;
  padding: 12px;
  text-align: left;
  color: var(--color-ink);
}

.buy-now {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: 0 0 44px;
  width: 44px;
  min-width: 44px;
  height: 44px;
  min-height: 44px;
  padding: 0;
  border: 1px solid #d7e3db;
  border-radius: 11px;
  color: #275c49;
  background: #e8efeb;
  box-shadow: none;
  cursor: pointer;
  transition: background 180ms ease, border-color 180ms ease;
}

.buy-now-icon {
  width: 20px;
  height: 20px;
}

.buy-now:hover,
.buy-now:focus-visible {
  border-color: #b8cfc1;
  background: #dce8e0;
}

.buy-now:active {
  background: #cfdfd5;
}

@media (prefers-reduced-motion: reduce) {
  .buy-now {
    transition: none;
  }
}

.buy-now:focus-visible {
  outline: 3px solid rgba(15, 107, 104, 0.24);
  outline-offset: 2px;
}

.product-card:hover,
.product-card:focus-visible {
  transform: translateY(-3px);
  border-color: rgba(15, 107, 104, 0.22);
  box-shadow: 0 16px 38px rgba(17, 24, 39, 0.1);
}

.product-card:focus-visible {
  outline: 3px solid rgba(15, 107, 104, 0.24);
  outline-offset: 4px;
}

.product-img-wrap {
  width: 100%;
  max-width: 100%;
  min-width: 0;
  align-self: start;
  aspect-ratio: 1;
  border-radius: 50%;
  overflow: hidden;
  background:
    radial-gradient(circle at 50% 35%, rgba(255, 255, 255, 0.98), transparent 42%),
    linear-gradient(145deg, var(--color-stage) 0%, rgba(15, 23, 42, 0.08) 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  border: 1px solid rgba(15, 23, 42, 0.06);
  box-shadow: inset 0 -18px 32px rgba(15, 23, 42, 0.07);
  box-sizing: border-box;
  flex-shrink: 0;
  transition: transform 300ms ease, box-shadow 300ms ease;
  transform-origin: center;
}

.product-card:hover .product-img-wrap {
  transform: translateY(-3px) scale(1.025);
  box-shadow: inset 0 -18px 32px rgba(15, 23, 42, 0.08), 0 10px 24px rgba(17, 24, 39, 0.09);
}

.product-img {
  width: 100%;
  max-width: 100%;
  height: 100%;
  max-height: 100%;
  object-fit: cover;
  border-radius: 50%;
  display: block;
}

.product-img-fallback {
  color: var(--color-brand);
  font-size: 3rem;
  font-weight: 900;
}

.product-info {
  padding: 12px 4px 4px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.product-main-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  min-width: 0;
}

.product-name {
  font-size: 1.05rem;
  font-weight: 750;
  color: var(--color-ink);
  margin: 0;
  min-width: 0;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
  line-height: 1.3;
  letter-spacing: 0;
}

.product-public-metrics {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  min-height: 20px;
  color: var(--color-muted);
  font-size: 0.82rem;
  line-height: 1;
  font-variant-numeric: tabular-nums;
}

.product-public-metrics span {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  min-width: 0;
  white-space: nowrap;
}

.product-public-metrics svg {
  color: var(--color-brand);
  font-size: 0.95rem;
}

.product-card:hover .product-name {
  color: var(--color-brand);
}

.studio-edit-button {
  position: absolute;
  top: 14px;
  right: 14px;
  z-index: 3;
  width: 32px;
  height: 32px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 0;
  border: 1px solid rgba(15, 107, 104, 0.2);
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.9);
  color: var(--color-brand-strong);
  box-shadow: 0 4px 14px rgba(15, 23, 42, 0.12);
  backdrop-filter: blur(10px);
  cursor: pointer;
  transition: transform 180ms ease, border-color 180ms ease, background 180ms ease;
}

.studio-edit-button:hover,
.studio-edit-button:focus-visible {
  transform: translateY(-1px);
  border-color: rgba(15, 107, 104, 0.42);
  background: var(--color-brand-soft);
}

.studio-edit-button:focus-visible {
  outline: 3px solid rgba(15, 107, 104, 0.24);
  outline-offset: 2px;
}

.product-card.has-admin-edit .product-activated-badge {
  right: 54px;
}

.product-activated-badge {
  position: absolute;
  top: 14px;
  right: 14px;
  z-index: 2;
  width: 28px;
  min-height: 28px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  padding: 0;
  border-radius: 999px;
  color: rgba(92, 59, 7, 0.78);
  background: rgba(255, 247, 214, 0.5);
  border: 1px solid rgba(194, 138, 26, 0.18);
  font-size: 0.78rem;
  font-weight: 750;
}

.product-activated-badge svg {
  color: rgba(151, 94, 10, 0.72);
  font-size: 0.86rem;
}

.product-badges {
  position: absolute;
  top: 22px;
  left: 22px;
  z-index: 2;
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  max-width: calc(100% - 76px);
}

.product-badge {
  display: inline-flex;
  align-items: center;
  min-height: 25px;
  padding: 0 9px;
  border: 1px solid rgba(255, 255, 255, 0.7);
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.88);
  box-shadow: 0 3px 12px rgba(15, 23, 42, 0.08);
  color: var(--color-ink);
  font-size: 0.7rem;
  font-weight: 800;
  letter-spacing: 0.04em;
  line-height: 1;
  backdrop-filter: blur(12px);
}

.product-badge.is-free,
.product-badge.is-new {
  color: var(--color-brand-strong);
  background: rgba(223, 245, 241, 0.92);
}

.product-badge.is-popular {
  color: #8a4b08;
  background: rgba(255, 244, 214, 0.94);
}

@media (max-width: 600px) {
  .product-card {
    padding: 9px;
    border-radius: 15px;
  }

  .product-info {
    padding: 10px 2px 2px;
    gap: 5px;
  }

  .product-badges {
    top: 15px;
    left: 15px;
    gap: 4px;
    max-width: calc(100% - 54px);
  }

  .product-badge {
    min-height: 22px;
    padding-inline: 7px;
    font-size: 0.62rem;
  }

  .product-name {
    font-size: 0.9rem;
  }

  .product-public-metrics {
    gap: 6px;
    font-size: 0.75rem;
  }

}
.product-card.showcase { border:0; background:none; padding:0; box-shadow:none; border-radius:0; }
.showcase .product-img-wrap { position:relative; isolation:isolate; border:0; background:#f8f8f7; border-radius:17px; box-shadow:none; }
.showcase .tint { position:absolute; inset:0; width:100%; height:100%; object-fit:cover; filter:blur(26px) saturate(1.7); transform:scale(1.4); opacity:.1; }
.showcase .product-img { position:relative; width:79%; height:79%; box-shadow:0 6px 10px -3px #16201533,0 1px 3px #0001; }
.showcase .save-face { position:absolute; right:0; top:0; z-index:2; margin:0; color:#252c28; background:radial-gradient(circle, #fffffff5 14px, transparent 15px); }
.showcase .save-face[aria-pressed=true], .showcase .save-face:hover { color:#00775f; }
.showcase .save-face :deep(svg) { width:16px; height:16px; }
.showcase .product-info { padding:10px 1px 0; gap:4px; }
.showcase .product-name { font-size:17px; letter-spacing:-.3px; font-weight:600; color:#181c1b; }
.showcase .face-tools { font-size:15px; color:#606763; font-weight:450; line-height:1.2; }
.showcase .product-activated-badge { left:8px; top:8px; right:auto; }
@media(max-width:850px){ .showcase .product-name { font-size:15px; } .showcase .face-tools { font-size:14px; } }
</style> 
