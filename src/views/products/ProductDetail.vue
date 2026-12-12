<template>
  <div
    class="product-detail-page"
    :aria-busy="productDetailLoading ? 'true' : 'false'"
  >
    <div class="product-detail-main">
      <div class="product-visual-wrap">
        <ProductImageGallery mobile-refined
          :images="product?.productImages || []"
          :fallback-image-url="productHeroImageUrl"
          :product-name="displayProduct?.name || t('product.previewAlt')"
        />
        <a
          v-if="product?.garminStoreUrl?.trim()"
          :href="product.garminStoreUrl" @click="recordDownloadClick(product.appId).catch(() => {})"
          class="product-btn product-btn-download product-btn-install product-btn-install--desktop"
        >
          {{ t('product.install') }}
          <el-icon class="btn-icon"><Download /></el-icon>
        </a>
        <button
          v-if="product?.appId && canShowBundleEntries"
          type="button"
          class="product-btn product-btn-studio"
          @click="handleCustomizeInStudio"
        >
          {{ t('product.customizeInStudio') }}
          <el-icon class="btn-icon"><MagicStick /></el-icon>
        </button>
      </div>
      <!-- 右侧信息区 -->
      <div class="product-info-wrap">
        <aside class="product-purchase-panel">
          <div class="product-eyebrow face-heading">
            <span>GARMIN WATCH FACE <span v-if="product?.appId">#{{ product.appId }}</span></span>
            <SaveFace v-if="product?.appId" :product="product" />
          </div>
          <h1 class="product-title">{{ displayProduct?.name }}</h1>
        <div v-if="hasPremiumAccess" class="product-activated-panel">
          <div class="product-activated-icon" aria-hidden="true">
            <el-icon><StarFilled /></el-icon>
          </div>
          <div>
            <div class="product-activated-title">{{ t('product.activatedTitle') }}</div>
            <div class="product-activated-desc">{{ t('product.activatedDesc') }}</div>
          </div>
        </div>
        <div v-else class="product-price">{{ productPriceLabel }}</div>
        <button v-if="product?.devices?.length" type="button" class="device-check"
          :class="{ unlisted: currentDevice && !selectedSupportedDevice }" @click="showDeviceSelector = true">
          <span v-if="currentDevice">{{ currentDevice.displayName }} · {{ selectedSupportedDevice ? t('product.deviceSupported') : t('product.deviceMissing') }}</span>
          <span v-else>{{ t('product.selectYourDevice') }}</span>
          <span aria-hidden="true">›</span>
        </button>
        <a v-if="product?.garminStoreUrl?.trim()" :href="product.garminStoreUrl" @click="recordDownloadClick(product.appId).catch(() => {})" class="product-btn product-btn-install product-btn-install--mobile">
          <el-icon class="btn-icon"><Download /></el-icon>{{ t('product.install') }}
        </a>
        <ul v-if="visibleTags.length" class="product-tags" :aria-label="localeStore.currentLocale.startsWith('zh') ? '标签' : 'Tags'">
          <li v-for="tag in visibleTags" :key="tag.id">
            <router-link class="product-tag" :to="addLocaleToPath(`/explore/tag/${encodeURIComponent(tag.slug)}/popular`, localeStore.currentLocale)">
              {{ localeStore.currentLocale.startsWith('zh') ? tag.nameZh?.trim() || tag.name : tag.name }}
            </router-link>
          </li>
        </ul>
        <dl v-if="productUpdatedLabel || product?.devices?.length" class="product-meta-list">
          <div v-if="productUpdatedLabel" class="product-meta-item">
            <dt>{{ t('product.lastUpdated') }}</dt>
            <dd>{{ productUpdatedLabel }}</dd>
          </div>
          <div v-if="product?.devices?.length" class="product-meta-item">
            <dt>{{ t('product.compatibility') }}</dt>
            <dd>{{ t('product.compatibleDevices', { count: product.devices.length }) }}</dd>
          </div>
          <div v-if="selectedSupportedDevice" class="product-meta-item product-meta-item--supported">
            <dt>{{ t('product.currentDevice') }}</dt>
            <dd>{{ selectedSupportedDevice.displayName }}</dd>
          </div>
        </dl>
        <ProductAdminPanel
          v-if="isAdmin && adminMetrics"
          :product="product"
          :metrics="adminMetrics"
          variant="detail"
          @changed="() => loadAdminMetrics()"
        />
        <div class="product-purchase-actions">
        <button
          v-if="product?.appId && product.price > 0 && !hasPremiumAccess"
          type="button"
          class="product-btn product-btn-buy"
          @click="handleBuyNow"
        >
          {{ t('product.buyNow') }}
          <el-icon class="btn-icon"><CreditCard /></el-icon>
        </button>
        <button
          v-if="isCartEnabled && product?.appId && product.price > 0 && !hasPremiumAccess"
          type="button"
          class="product-btn product-btn-cart"
          :class="{ active: isInCart }"
          @click="toggleCart"
        >
          {{ isInCart ? t('cart.goToCart') : t('product.addToCart') }}
          <el-icon class="btn-icon"><ShoppingCart /></el-icon>
        </button>
        </div>
        </aside>
        <div class="product-more-information">
        <h2 id="product-summary-title" class="product-content-heading">{{ t('product.detailsTitle') }}</h2>
        <div class="product-detail-sections">


        <img
          v-if="product?.bannerImageUrl?.trim()"
          class="product-banner"
          :src="product.bannerImageUrl.trim()"
          :alt="displayProduct?.name || t('product.previewAlt')"
          loading="lazy"
        />
        <section v-if="displayProduct?.description" class="product-summary" aria-labelledby="product-summary-title">
          <div
            class="product-desc"
            :class="{ collapsed: productDescriptionNeedsToggle && !isProductDescriptionExpanded }"
            v-html="renderedProductDescription"
          ></div>
          <button
            v-if="productDescriptionNeedsToggle"
            type="button"
            class="product-desc-toggle"
            :aria-expanded="isProductDescriptionExpanded"
            @click="isProductDescriptionExpanded = !isProductDescriptionExpanded"
          >
            {{ isProductDescriptionExpanded ? t('product.showLessDetails') : t('product.showMoreDetails') }}
          </button>
        </section>
        <details v-if="product?.garminStoreUrl?.trim()" class="product-disclosure install-section">
          <summary>{{ t('product.installTitle') }}<span class="disclosure-indicator" aria-hidden="true">+</span></summary>
          <div class="disclosure-content">
          <div class="install-subtitle">{{ t('product.installSubtitle') }}</div>
          <div class="install-methods">
            <div class="qrcode-section">
              <div class="qrcode-title">{{ t('product.qrTitle') }}</div>
              <div class="qrcode-container" ref="qrcodeBoxRef">
                <qrcode-vue
                  ref="qrcodeRef"
                  :value="product.garminStoreUrl"
                  :size="128"
                  :level="'M'"
                  :render-as="'canvas'"
                  class="qrcode-img"
                />
                <div class="qrcode-actions">
                  <button class="qrcode-action-btn" @click="saveQRCode" :title="t('product.saveQr')">
                    <el-icon><Download /></el-icon>
                  </button>
                  <button class="qrcode-action-btn" @click="shareQRCode" :title="t('product.shareQr')">
                    <el-icon><Share /></el-icon>
                  </button>
                </div>
              </div>
              <div class="qrcode-help">
                <span class="qrcode-help-text">{{ t('product.qrHelp') }}</span>
              </div>
            </div>
            <div class="install-or">or</div>
            <div class="button-section">
              <div class="button-title">{{ t('product.websiteConfirmTitle') }}</div>
              <button class="product-btn product-btn-download" @click="handleDownload">
                {{ t('product.websiteOption') }}
              </button>
            </div>
          </div>
          </div>
        </details>
        <!-- Supported Devices -->
        <details v-if="product?.devices && product.devices.length" class="product-disclosure devices-section">
          <summary>
            <span>{{ t('product.supportedDevices') }}<small>{{ t('product.compatibleDevices', { count: product.devices.length }) }}</small></span>
            <span class="disclosure-indicator" aria-hidden="true">+</span>
          </summary>
          <div class="disclosure-content">
          <div v-if="selectedSupportedDevice" class="current-device-support" role="status">
            <div class="current-device-icon" aria-hidden="true">
              <el-icon><Check /></el-icon>
            </div>
            <div class="current-device-copy">
              <div class="current-device-title">{{ t('product.deviceSupported') }}</div>
              <div class="current-device-name">{{ selectedSupportedDevice.displayName }}</div>
            </div>
          </div>
          <div v-else class="devices-header">
            <div class="devices-title">{{ t('product.supportedDevices') }}</div>
            <div class="devices-subtitle">
              {{ t('product.compatibleDevicesPreview', { count: product.devices.length }) }}
            </div>
          </div>
          <div v-if="!selectedSupportedDevice" class="devices-grid">
            <div
              v-for="d in displayedDevices"
              :key="d.id || d.deviceId || d.displayName"
              class="device-card"
              :title="d.displayName"
            >
              <div class="device-avatar">
                <img v-if="d.imageUrl" :src="d.imageUrl" :alt="d.displayName" />
                <div v-else class="device-fallback">W</div>
              </div>
              <div class="device-name">{{ d.displayName }}</div>
            </div>
          </div>
          <button
            v-if="!selectedSupportedDevice"
            type="button"
            class="devices-select-btn"
            @click="showDeviceSelector = true"
          >
            {{ t('product.selectYourDevice') }}
          </button>
          </div>
        </details>
        <DeviceSelector v-model="showDeviceSelector" />
        <div class="unlock-section">
          <button class="product-btn product-btn-unlock" @click="handleUnlock">
            {{ t('product.unlockTrial') }} <el-icon class="btn-icon"><Lock /></el-icon>
          </button>
          <button class="product-btn product-btn-already-purchased" @click="handleAlreadyPurchased">
            {{ t('product.alreadyPurchased') }}
          </button>
        </div>
        </div>
        </div>
      </div>
    </div>
    <DesignerProductsFeed v-if="product?.appId && product.ownerId" :app-id="product.appId" :owner-id="product.ownerId" />
    <MobileProductActionBar
      :visible="mobileActionState.visible"
      :show-price="Boolean(mobilePriceLabel)"
      :price-label="mobilePriceLabel"
      :primary-label="mobilePrimaryLabel"
      :primary-disabled="false"
      :secondary-label="mobileSecondaryLabel"
      @primary="mobilePrimaryAction"
      @secondary="toggleCart"
    />
  </div>
</template>

<script setup lang="ts">
import { recordDownloadClick } from '@/api/download-clicks'
import { useProductLocalization } from '@/composables/useProductLocalization'
const localized = useProductLocalization()
import { ref, nextTick, computed, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import {
  Check,
  CreditCard,
  Download,
  Lock,
  MagicStick,
  Share,
  ShoppingCart,
  StarFilled,
} from '@element-plus/icons-vue'
import { useProductStore } from '@/store/product'
import { useCartStore } from '@/store/cart'
import { useUserStore } from '@/store/user'
import { recordDownloadReward } from '@/api/userRewards'
import type {
  ProductStoreMetricsVO,
  ProductVO,
} from '@/types'
import QrcodeVue from 'qrcode.vue'
import { applySeo, productSeo } from '@/seo'
import { isAllowedGarminStoreUrl } from '@/utils/garminStore'
import { addLocaleToPath, getRouteLocaleParam, useLocaleStore } from '@/store/locale'
import { useCountDisplay } from '@/composables/useCountDisplay'
import { fetchAdminStoreMetrics } from '@/api/product'
import { getStudioUrl, openStudioUrl } from '@/utils/studio'
import { useI18n } from '@/i18n'
import { showAddedToCartMessage } from '@/utils/cartFeedback'
import { isCartEnabled } from '@/config/features'
import { hasBundleStoreEntryAccess, hasPremiumEntitlement } from '@/utils/entitlements'
import { resolveMobileProductActionState } from '@/utils/productMobileAction'
import ProductAdminPanel from '@/components/ProductAdminPanel.vue'
import DeviceSelector from '@/components/DeviceSelector.vue'
import ProductImageGallery from '@/components/ProductImageGallery.vue'
import MobileProductActionBar from '@/components/storefront/MobileProductActionBar.vue'
import DesignerProductsFeed from '@/components/storefront/DesignerProductsFeed.vue'
import {
  useLatestRouteProductLoad,
  type LatestProductLoadGuard,
  type LatestRouteProductLoadContext,
} from '@/composables/useLatestRouteProductLoad'

const route = useRoute()
const router = useRouter()
const productStore = useProductStore()
const cartStore = useCartStore()
const userStore = useUserStore()
const localeStore = useLocaleStore()
const { t } = useI18n()
const { isAdmin } = useCountDisplay()
const product = ref<ProductVO | null>(null)
const displayProduct = computed(() => product.value ? localized(product.value) : null)
const adminMetrics = ref<ProductStoreMetricsVO | null>(null)
import { selectedDevice as localSelectedDevice } from '@/composables/selectedDevice'
import { rememberFace } from '@/composables/watchLibrary'
import SaveFace from '@/components/SaveFace.vue'
const showDeviceSelector = ref(false)
const isProductDescriptionExpanded = ref(false)
// const templateText = ref('your heart beat is {{hr}}, today walk {{steps}} steps.')

const productHeroImageUrl = computed(() => {
  return (
    product.value?.rawImageUrl
    || product.value?.previewImageUrl
    || product.value?.garminImageUrl
    || ''
  )
})

const isInCart = computed(() => cartStore.hasItem(product.value?.appId))
const hasPremiumAccess = computed(() => hasPremiumEntitlement(userStore.userInfo))
const canShowBundleEntries = computed(() => hasBundleStoreEntryAccess(userStore.userInfo))
const mobileActionState = computed(() => resolveMobileProductActionState({
  appId: product.value?.appId,
  hasEntitlement: hasPremiumAccess.value || product.value?.price === 0,
  garminStoreUrl: product.value?.garminStoreUrl,
  cartEnabled: isCartEnabled,
  isInCart: isInCart.value,
}))
const productPriceLabel = computed(() =>
  product.value?.price == null ? '' : product.value.price === 0
    ? t('product.badge.free')
    : `$${product.value?.price?.toFixed(2) ?? '0.00'}`,
)
const mobilePriceLabel = computed(() =>
  hasPremiumAccess.value
    ? t('product.activated')
    : productPriceLabel.value,
)
const mobilePrimaryLabel = computed(() =>
  mobileActionState.value.primaryAction === 'download'
    ? t('product.install')
    : mobileActionState.value.primaryAction === 'buy'
      ? t('product.buyNow')
      : '',
)
const mobileSecondaryLabel = computed(() =>
  mobileActionState.value.secondaryAction === 'go-to-cart'
    ? t('cart.goToCart')
    : mobileActionState.value.secondaryAction === 'add-to-cart'
      ? t('product.addToCart')
      : '',
)
const toggleCart = () => {
  if (!isCartEnabled) return
  if (!product.value?.appId) return
  if (cartStore.hasItem(product.value.appId)) {
    router.push(addLocaleToPath('/user/cart', localeStore.currentLocale))
    return
  }
  cartStore.toggle(product.value)
  showAddedToCartMessage(router, localeStore.currentLocale, {
    added: t('cart.added'),
    viewCart: t('cart.viewCart'),
  })
}

const handleBuyNow = () => {
  if (!product.value?.appId) return
  router.push({
    path: addLocaleToPath('/purchase-options', localeStore.currentLocale),
    query: { appId: String(product.value.appId) }
  })
}

const handleDownload = () => {
  if (product.value && product.value.garminStoreUrl) {
    void recordDownloadClick(product.value.appId).catch(() => {})
    if (userStore.token && userStore.userInfo?.id) {
      const rewardUserId = userStore.userInfo.id
      void recordDownloadReward(product.value.appId, userStore.token).then(result => {
        if (userStore.userInfo?.id !== rewardUserId) return
        if (result.credits > 0) {
          ElMessage.success(t('rewards.downloadEarned', { credits: result.credits }))
        }
      }).catch(() => {
        if (userStore.userInfo?.id === rewardUserId) ElMessage.info(t('rewards.downloadUnconfirmed'))
      })
    }
    // 保存当前页面状态到sessionStorage，防止页面刷新时丢失
    try {
      sessionStorage.setItem('productDetailState', JSON.stringify({
        productId: route.params.id,
        scrollPosition: window.scrollY,
        timestamp: Date.now()
      }))
    } catch (error) {
      console.warn('Failed to save page state:', error)
    }
    
    if (isAllowedGarminStoreUrl(product.value.garminStoreUrl)) {
      window.open(product.value.garminStoreUrl, '_blank', 'noopener,noreferrer')
    }
  } else {
    ElMessage.error('Download link is not available')
  }
}

const mobilePrimaryAction = () => {
  if (mobileActionState.value.primaryAction === 'download') {
    handleDownload()
  } else if (mobileActionState.value.primaryAction === 'buy') {
    handleBuyNow()
  }
}

const handleUnlock = () => {
  router.push(addLocaleToPath('/code', localeStore.currentLocale))
}

const handleAlreadyPurchased = () => {
  router.push(addLocaleToPath('/activate', localeStore.currentLocale))
}

const handleCustomizeInStudio = () => {
  const appId = product.value?.appId
  if (!appId) return

  openStudioUrl(new URL(`/faces/${appId}`, getStudioUrl()).toString())
}

const loadAdminMetricsFor = async (guard: LatestProductLoadGuard) => {
  if (!guard.isCurrent()) return
  if (!isAdmin.value) {
    guard.commit(() => {
      adminMetrics.value = null
    })
    return
  }
  try {
    const list = await fetchAdminStoreMetrics([guard.appId])
    guard.commit(() => {
      adminMetrics.value = list?.[0] || null
    })
  } catch (error) {
    guard.commit(() => {
      adminMetrics.value = null
    })
  }
}

const loadAdminMetrics = async () => {
  const appId = product.value?.appId
  if (!appId) return
  await loadAdminMetricsFor(captureCurrentProductGuard(appId))
}

// QR Code functionality
const qrcodeRef = ref<any>(null)
const qrcodeBoxRef = ref<HTMLElement | null>(null)

// Devices preview
const maxVisibleDevices = 5
const displayedDevices = computed(() => {
  const list = product.value?.devices || []
  return list.slice(0, maxVisibleDevices)
})

const currentDevice = computed(() => {
  return localSelectedDevice.value || userStore.userInfo?.device || null
})

const selectedSupportedDevice = computed(() => {
  const selected = currentDevice.value
  const devices = product.value?.devices || []
  if (!selected || !devices.length) return null

  const selectedId = selected.id ? String(selected.id) : ''
  const selectedDeviceId = selected.deviceId ? String(selected.deviceId) : ''

  const isSupported = devices.some((device) => {
    return (
      (selectedId && String(device.id) === selectedId) ||
      (selectedDeviceId && String(device.deviceId) === selectedDeviceId)
    )
  })

  return isSupported ? selected : null
})

const productUpdatedLabel = computed(() => {
  const value = product.value?.updatedAt
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return new Intl.DateTimeFormat(localeStore.currentLocale, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }).format(date)
})

const visibleTags = computed(() => (product.value?.tags || [])
  .filter((tag) => tag.status === 1 && tag.name?.trim() && tag.slug?.trim())
  .filter((tag, index, tags) => tags.findIndex((item) => item.id === tag.id) === index)
  .sort((a, b) => (b.sort ?? 0) - (a.sort ?? 0) || b.id - a.id))

const renderedProductDescription = computed(() => {
  return renderProductDescription(displayProduct.value?.description || '')
})

const productDescriptionNeedsToggle = computed(() => {
  const description = displayProduct.value?.description || ''
  const text = description.replace(/[#*_`>\-+\d.\s]+/g, ' ').replace(/\s+/g, ' ').trim()
  const lineCount = description.split(/\r\n|\r|\n/).filter((line) => line.trim()).length
  return text.length > 320 || lineCount > 6
})

const getNotFoundPath = () => {
  const routeLang = Array.isArray(route.params.lang) ? route.params.lang[0] : route.params.lang
  const locale = getRouteLocaleParam(routeLang)
  return locale ? `/${locale}/404` : '/404'
}

const escapeHtml = (value: string) => {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

const renderInlineMarkdown = (value: string) => {
  return escapeHtml(value)
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(
      /(https?:\/\/[^\s<]+)/g,
      '<a href="$1" target="_blank" rel="noopener noreferrer">$1</a>'
    )
}

const isChipSectionTitle = (value: string) => {
  return /metrics|data types|date|time|goal|charts/i.test(value)
}

const renderProductDescription = (description: string) => {
  const lines = description
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .split('\n')

  const html: string[] = []
  let paragraph: string[] = []
  let list: string[] = []
  let chips: string[] = []
  let collectingChips = false

  const flushParagraph = () => {
    if (!paragraph.length) return
    html.push(`<p>${renderInlineMarkdown(paragraph.join(' '))}</p>`)
    paragraph = []
  }

  const flushList = () => {
    if (!list.length) return
    html.push(`<ul>${list.map((item) => `<li>${renderInlineMarkdown(item)}</li>`).join('')}</ul>`)
    list = []
  }

  const flushChips = () => {
    if (!chips.length) return
    html.push(
      `<div class="detail-chip-grid">${chips
        .map((item) => `<span>${renderInlineMarkdown(item)}</span>`)
        .join('')}</div>`
    )
    chips = []
  }

  const flushAll = () => {
    flushParagraph()
    flushList()
    flushChips()
  }

  lines.forEach((rawLine) => {
    const line = rawLine.trim()

    if (!line) {
      flushParagraph()
      flushList()
      return
    }

    const heading = line.match(/^(#{1,6})\s+(.+)$/)
    if (heading) {
      flushAll()
      const level = heading[1].length <= 1 ? 'h3' : 'h4'
      const title = heading[2].trim()
      collectingChips = isChipSectionTitle(title)
      html.push(`<${level}>${renderInlineMarkdown(title)}</${level}>`)
      return
    }

    const bullet = line.match(/^[-*+]\s+(.+)$/)
    const numbered = line.match(/^\d+\.\s+(.+)$/)
    if (bullet || numbered) {
      flushParagraph()
      flushChips()
      list.push((bullet?.[1] || numbered?.[1] || '').trim())
      return
    }

    if (collectingChips && line.length <= 64 && !/[.!?。！？]$/.test(line)) {
      flushParagraph()
      flushList()
      chips.push(line)
      return
    }

    flushList()
    flushChips()
    paragraph.push(line)
  })

  flushAll()

  return html.join('')
}

const saveQRCode = async () => {
  try {
    if (!product.value?.garminStoreUrl) return

    // Wait for DOM to ensure QR is rendered
    await nextTick()

    // Prefer querying inside container to avoid instance differences
    const container = qrcodeBoxRef.value
    let el: HTMLCanvasElement | SVGElement | (HTMLElement & { toBlob?: any; toDataURL?: any; }) | undefined | null = null

    const tryLocate = () => {
      return (container?.querySelector('canvas') as HTMLCanvasElement | null)
        || (container?.querySelector('svg') as SVGElement | null)
        || (qrcodeRef.value?.$el as HTMLElement | undefined)
    }

    el = tryLocate()
    // Retry up to 3 times with short delays
    for (let i = 0; !el && i < 3; i++) {
      await new Promise((r) => setTimeout(r, 50))
      el = tryLocate()
    }

    if (!el) {
      ElMessage.error(t('product.qrNotReady'))
      return
    }

    // If rendered as canvas (default)
    if (el instanceof HTMLCanvasElement) {
      // Prefer toBlob when available
      if (el.toBlob) {
        el.toBlob((blob) => {
          if (!blob) {
            ElMessage.error('Failed to generate image')
            return
          }
          const url = URL.createObjectURL(blob)
          const a = document.createElement('a')
          a.href = url
          a.download = `${displayProduct.value?.name || 'garmin-app'}-qrcode.png`
          document.body.appendChild(a)
          a.click()
          document.body.removeChild(a)
          URL.revokeObjectURL(url)
          ElMessage.success(t('product.qrSaved'))
        }, 'image/png')
      } else {
        // Fallback for older browsers
        const dataUrl = el.toDataURL('image/png')
        const a = document.createElement('a')
        a.href = dataUrl
        a.download = `${displayProduct.value?.name || 'garmin-app'}-qrcode.png`
        document.body.appendChild(a)
        a.click()
        document.body.removeChild(a)
        ElMessage.success(t('product.qrSaved'))
      }
      return
    }

    // If rendered as SVG (in case render-as changes)
    if (el instanceof SVGElement) {
      const serializer = new XMLSerializer()
      const svgStr = serializer.serializeToString(el)
      const blob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `${displayProduct.value?.name || 'garmin-app'}-qrcode.svg`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
      ElMessage.success(t('product.qrSaved'))
      return
    }

    // As a final fallback, try querying a canvas inside
    const canvas = el.querySelector?.('canvas') as HTMLCanvasElement | null
    if (canvas) {
      const dataUrl = canvas.toDataURL('image/png')
      const a = document.createElement('a')
      a.href = dataUrl
      a.download = `${displayProduct.value?.name || 'garmin-app'}-qrcode.png`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      ElMessage.success(t('product.qrSaved'))
      return
    }

    ElMessage.error(t('product.qrAccessFailed'))
  } catch (error) {
    console.error('Error saving QR code:', error)
      ElMessage.error(t('product.qrSaveFailed'))
  }
}

const shareQRCode = async () => {
  try {
    if (!product.value?.garminStoreUrl) return
    
    // Check if Web Share API is supported
    if (navigator.share) {
      await navigator.share({
        title: `${displayProduct.value?.name} - Garmin App`,
        text: 'Check out this Garmin app!',
        url: product.value.garminStoreUrl
      })
      ElMessage.success('Shared successfully!')
    } else {
      // Fallback: copy to clipboard
      await navigator.clipboard.writeText(product.value.garminStoreUrl)
      ElMessage.success('Link copied to clipboard!')
    }
  } catch (error) {
    console.error('Error sharing:', error)
    ElMessage.error('Failed to share')
  }
}

const resetProductDetailState = () => {
  product.value = null
  adminMetrics.value = null
  showDeviceSelector.value = false
  isProductDescriptionExpanded.value = false
}

const restoreProductDetailState = (
  context: LatestRouteProductLoadContext<ProductVO>,
) => {
  // 恢复页面状态（如果用户从外部链接返回）
  try {
    const savedState = sessionStorage.getItem('productDetailState')
    if (savedState) {
      const state = JSON.parse(savedState)
      // 检查是否是同一个产品页面，且时间不超过30分钟
      if (String(state.productId) === context.routeId && (Date.now() - state.timestamp) < 30 * 60 * 1000) {
        // 恢复滚动位置
        setTimeout(() => {
          if (!context.isCurrent()) return
          window.scrollTo(0, state.scrollPosition)
        }, 100)

        // 清除已使用的状态
        context.commit(() => {
          sessionStorage.removeItem('productDetailState')
        })
      }
    }
  } catch (error) {
    if (context.isCurrent()) {
      console.warn('Failed to restore page state:', error)
    }
  }
}

const {
  productDetailLoading,
  loadRouteProduct,
  captureCurrentProductGuard,
} = useLatestRouteProductLoad<ProductVO>({
  resetState: resetProductDetailState,
  fetchProduct: (productId) => productStore.getProductDetail(productId),
  commitProduct: (productDetail) => {
    product.value = productDetail
    rememberFace('recent', productDetail)
  },
  getCurrentAppId: () => product.value?.appId ?? null,
  loadDownstream: async (context) => {
    await Promise.all([
      loadAdminMetricsFor(context),
    ])
    context.commit(() => {
      if (!product.value) return
      applySeo(productSeo(localized(product.value), route.path))
      restoreProductDetailState(context)
    })
  },
  handleMissing: () => router.replace(getNotFoundPath()),
  logWarning: (message, error) => console.warn(message, error),
})

watch(
  () => route.params.id,
  (nextProductId) => {
    void loadRouteProduct(nextProductId)
  },
  { immediate: true, flush: 'sync' },
)

watch(() => [localeStore.currentLocale, route.path], () => {
  if (product.value) applySeo(productSeo(localized(product.value), route.path))
})


</script>

<style scoped>
.product-tags { display: flex; flex-wrap: wrap; gap: 8px; list-style: none; padding: 0; margin: 0 0 24px; }
.product-tag { display: inline-block; max-width: 100%; overflow-wrap: anywhere; border-radius: 999px; padding: 7px 16px; background: #f1f3f5; color: #475569; font-size: 15px; line-height: 1.5; text-decoration: none; }
.product-tag:hover { background: #e2e8f0; color: #0f172a; }
.product-tag:focus-visible { outline: 2px solid #475569; outline-offset: 3px; }

.product-detail-page {
  width: 100%;
  box-sizing: border-box;
  min-height: 100vh;
  background:
    #fbfcfb;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  padding: 40px 32px 96px;
}
.product-detail-main {
  display: flex;
  flex-direction: row;
  align-items: flex-start;
  justify-content: center;
  width: 100%;
  max-width: 1200px;
  gap: 48px;
}
.product-more-information {
  width: 100%;
  margin-top: 24px;
}
.product-more-information .product-detail-sections {
  margin-top: 0;
  gap: 20px;
}
.product-info-wrap *,
.product-visual-wrap * {
  box-sizing: border-box;
}
.product-visual-wrap {
  position: relative;
  width: 320px;
  min-width: 0;
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: 18px;
}
.product-info-wrap {
  --detail-content-width: 100%;
  flex: 1 1 0;
  width: var(--detail-content-width);
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  justify-content: flex-start;
  margin-top: 0;
  min-width: 0;
}
.product-purchase-panel {
  width: 100%;
  padding: 0 0 24px;
  border-bottom: 1px solid var(--color-line);
}
.product-eyebrow {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  margin-bottom: 12px;
  color: var(--color-brand);
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 1.6px;
}
.product-eyebrow span {
  color: var(--color-muted);
  letter-spacing: 0;
}
.product-banner {
  display: block;
  width: 100%;
  height: auto;
  border-radius: 12px;
}
.product-summary {
  padding: 20px;
  border: 1px solid var(--color-line);
  border-radius: 12px;
  background: #fff;
}
.product-detail-sections {
  display: grid;
  width: var(--detail-content-width);
  gap: 4px;
  margin-top: 28px;
}
.product-meta-list {
  display: flex;
  flex-wrap: wrap;
  gap: 20px 28px;
  margin: 22px 0;
  padding: 20px 0;
  border-top: 1px solid var(--color-line);
  border-bottom: 1px solid var(--color-line);
}
.product-meta-item {
  flex: 1 1 150px;
  min-width: 0;
}
.product-meta-item + .product-meta-item {
  border-left: 1px solid var(--color-line);
  padding-left: 28px;
}
.product-meta-item dt,
.product-meta-item dd {
  margin: 0;
  line-height: 1.5;
}
.product-meta-item dt {
  margin-bottom: 6px;
  color: var(--color-muted);
  font-size: 0.75rem;
}
.product-meta-item dd {
  color: var(--color-ink);
  font-size: 0.95rem;
  font-weight: 650;
  overflow-wrap: anywhere;
}
.product-meta-item--supported dd {
  color: var(--color-brand-strong);
}
.product-title {
  font-size: clamp(2.1rem, 4vw, 3.2rem);
  font-weight: 700;
  color: var(--color-ink);
  margin-bottom: 12px;
  letter-spacing: 0;
  line-height: 1.08;
  overflow-wrap: anywhere;
}
.product-price {
  font-size: 1.35rem;
  color: var(--color-brand);
  font-weight: 800;
  margin-bottom: 16px;
  margin-top: 0;
}
.product-activated-panel {
  width: var(--detail-content-width);
  display: flex;
  align-items: center;
  gap: 14px;
  margin: 0 0 18px;
  padding: 14px 16px;
  border-radius: 16px;
  border: 1px solid rgba(194, 138, 26, 0.26);
  background:
    linear-gradient(135deg, rgba(255, 248, 218, 0.98) 0%, rgba(248, 224, 148, 0.82) 100%);
  color: #5f3b00;
  box-shadow: 0 14px 34px rgba(148, 107, 31, 0.12);
}
.product-activated-icon {
  width: 44px;
  height: 44px;
  flex: 0 0 44px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.72);
  color: #b7791f;
  font-size: 1.35rem;
  box-shadow: inset 0 0 0 1px rgba(194, 138, 26, 0.18);
}
.product-activated-title {
  color: #4a3000;
  font-size: 1rem;
  font-weight: 850;
  line-height: 1.2;
}
.product-activated-desc {
  margin-top: 3px;
  color: rgba(74, 48, 0, 0.74);
  font-size: 0.9rem;
  line-height: 1.35;
}
.product-btn {
  width: var(--detail-content-width);
  max-width: 100%;
  min-height: 48px;
  border-radius: 10px;
  font-size: 0.95rem;
  font-weight: 600;
  margin-bottom: 18px;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: transform 180ms ease, box-shadow 180ms ease, background 180ms ease, border-color 180ms ease;
  cursor: pointer;
  outline: none;
  border: none;
}

.btn-icon {
  margin-left: 10px;
  font-size: 1.15em;
}
.product-btn-install {
  width: 100%;
  margin-bottom: 0;
  text-decoration: none;
}
.product-btn-install:focus-visible {
  outline: 2px solid var(--color-brand-strong);
  outline-offset: 3px;
}
.product-btn-download {
  background: var(--color-brand);
  color: #fff;
  box-shadow: 0 2px 12px 0 rgba(0,0,0,0.08);
}
.product-btn-download:hover {
  background: var(--color-brand-strong);
}
.product-btn-buy {
  width: var(--detail-content-width);
  height: 56px;
  margin-bottom: 14px;
  color: #fff;
  background: var(--color-brand);
  box-shadow: 0 16px 34px rgba(15, 107, 104, 0.22);
}
.product-btn-buy:hover:not(:disabled) {
  background: var(--color-brand-strong);
  transform: translateY(-1px);
}
.product-btn-buy:disabled {
  cursor: wait;
  opacity: 0.72;
}
.product-btn-cart {
  width: var(--detail-content-width);
  height: 56px;
  margin-bottom: 26px;
  color: var(--color-brand);
  background: #fff;
  border: 1px solid rgba(15, 107, 104, 0.24);
  box-shadow: var(--shadow-sm);
}
.product-btn-cart:hover,
.product-btn-cart.active {
  color: var(--color-brand-strong);
  background: var(--color-brand-soft);
  border-color: rgba(15, 107, 104, 0.34);
}
.product-btn-studio {
  width: 100%;
  height: 56px;
  margin-bottom: 0;
  color: #fff;
  background: linear-gradient(135deg, var(--color-brand) 0%, var(--color-brand-strong) 100%);
  border: 1px solid rgba(15, 107, 104, 0.22);
  box-shadow: 0 14px 30px rgba(15, 107, 104, 0.18);
}
.product-btn-studio:hover {
  transform: translateY(-1px);
  box-shadow: 0 18px 36px rgba(15, 107, 104, 0.22);
}
.product-btn-unlock {
  background: var(--color-brand);
  color: #fff;
  border: none;
  font-weight: 700;
  font-size: 1.22rem;
  box-shadow: 0 14px 30px rgba(15, 107, 104, 0.18);
  height: 64px;
  width: var(--detail-content-width);
  max-width: 100%;
  margin-bottom: 0;
  margin-top: 0;
  border-radius: 999px;
  transition: box-shadow 0.2s, background 0.2s;
}
.product-btn-unlock:hover {
  background: var(--color-brand-strong);
  box-shadow: 0 18px 38px rgba(15, 107, 104, 0.22);
}

.product-btn-already-purchased {
  background: #fff;
  color: var(--color-ink);
  border: 1px solid var(--color-line);
  font-weight: 600;
  font-size: 1.1rem;
  box-shadow: 0 2px 12px 0 rgba(0,0,0,0.05);
  height: 56px;
  width: var(--detail-content-width);
  max-width: 100%;
  margin-bottom: 0;
  margin-top: 12px;
  border-radius: 999px;
  transition: all 0.2s;
}

.product-btn-already-purchased:hover {
  background: var(--color-surface-soft);
  border-color: rgba(15, 107, 104, 0.2);
  box-shadow: 0 4px 18px 0 rgba(0,0,0,0.08);
}
.product-section-title {
  font-size: 1.18rem;
  font-weight: 800;
  margin: 0 0 18px 0;
  color: var(--color-ink);
  letter-spacing: 0;
}
.product-summary {
  width: var(--detail-content-width);
  margin: 4px 0 28px 0;
  padding-top: 22px;
  border-top: 1px solid var(--color-line);
}
.product-desc {
  position: relative;
  font-size: 1rem;
  color: var(--color-muted);
  line-height: 1.72;
  max-width: 100%;
  overflow: hidden;
}
.product-desc.collapsed {
  max-height: 11.9em;
}
.product-desc.collapsed::after {
  content: "";
  position: absolute;
  right: 0;
  bottom: 0;
  left: 0;
  height: 4.2em;
  background: linear-gradient(180deg, rgba(251, 253, 252, 0), #fbfdfc 86%);
  pointer-events: none;
}
.product-desc-toggle {
  min-height: 44px;
  margin-top: 8px;
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--color-brand);
  font: inherit;
  font-weight: 800;
  cursor: pointer;
}
.product-desc-toggle:hover {
  color: var(--color-brand-strong);
}
.product-desc :deep(h3),
.product-desc :deep(h4) {
  color: var(--color-ink);
  line-height: 1.25;
  letter-spacing: 0;
}
.product-desc :deep(h3) {
  margin: 24px 0 12px;
  font-size: 1.12rem;
  font-weight: 800;
}
.product-desc :deep(h4) {
  margin: 20px 0 10px;
  font-size: 0.98rem;
  font-weight: 800;
}
.product-desc :deep(h3:first-child),
.product-desc :deep(h4:first-child),
.product-desc :deep(p:first-child) {
  margin-top: 0;
}
.product-desc :deep(p) {
  margin: 0 0 14px;
}
.product-desc :deep(strong) {
  color: var(--color-ink);
  font-weight: 800;
}
.product-desc :deep(a) {
  color: var(--color-brand);
  font-weight: 700;
  text-decoration: underline;
  text-decoration-thickness: 1px;
  text-underline-offset: 3px;
  overflow-wrap: anywhere;
}
.product-desc :deep(a:hover) {
  color: var(--color-brand-strong);
}
.product-desc :deep(code) {
  padding: 2px 6px;
  border-radius: 6px;
  background: var(--color-brand-soft);
  color: var(--color-brand-strong);
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 0.92em;
}
.product-desc :deep(ul) {
  display: grid;
  gap: 8px;
  margin: 0 0 18px;
  padding: 0;
  list-style: none;
}
.product-desc :deep(li) {
  position: relative;
  padding-left: 20px;
  color: var(--color-muted);
}
.product-desc :deep(li::before) {
  content: "";
  position: absolute;
  left: 2px;
  top: 0.78em;
  width: 7px;
  height: 7px;
  border-radius: 999px;
  background: var(--color-accent);
  transform: translateY(-50%);
}
.product-desc :deep(.detail-chip-grid) {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin: 0 0 18px;
}
.product-desc :deep(.detail-chip-grid span) {
  display: inline-flex;
  align-items: center;
  min-height: 32px;
  padding: 6px 10px;
  border-radius: 999px;
  border: 1px solid rgba(15, 107, 104, 0.14);
  background: var(--color-brand-soft);
  color: var(--color-brand-strong);
  font-size: 0.9rem;
  font-weight: 700;
}
.install-section {
  margin: 0 0 32px 0;
  width: var(--detail-content-width);
  padding: 24px;
  background: rgba(255, 255, 255, 0.82);
  border: 1px solid var(--color-line);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-sm);
}
/* Devices */
.devices-section {
  width: var(--detail-content-width);
  margin: 12px 0 24px 0;
}
.current-device-support {
  display: flex;
  align-items: center;
  gap: 14px;
  width: 100%;
  padding: 16px 18px;
  border: 1px solid rgba(15, 107, 104, 0.18);
  border-radius: var(--radius-lg);
  background: linear-gradient(180deg, #ffffff 0%, var(--color-brand-soft) 100%);
  box-shadow: var(--shadow-sm);
}
.current-device-icon {
  width: 44px;
  height: 44px;
  border-radius: 999px;
  background: var(--color-brand);
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  flex: 0 0 44px;
  font-size: 1.25rem;
}
.current-device-copy {
  min-width: 0;
}
.current-device-title {
  color: var(--color-ink);
  font-size: 1rem;
  font-weight: 800;
  line-height: 1.25;
}
.current-device-name {
  margin-top: 4px;
  color: var(--color-muted);
  font-size: 0.95rem;
  line-height: 1.35;
  overflow-wrap: anywhere;
}
.devices-header {
  display: flex;
  flex-direction: column;
  gap: 4px;
  align-items: flex-start;
}
.devices-title {
  font-size: 1.15rem;
  font-weight: 800;
  color: var(--color-ink);
  letter-spacing: 0.3px;
}
.devices-subtitle {
  font-size: 0.95rem;
  color: var(--color-muted);
}
.devices-grid {
  margin-top: 12px;
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
}
.device-card {
  display: flex;
  align-items: center;
  gap: 10px;
  background: #fff;
  border: 1px solid var(--color-line);
  border-radius: var(--radius-sm);
  padding: 10px 12px;
  box-shadow: 0 1px 2px rgba(0,0,0,0.04);
  min-width: 0;
}
.device-avatar {
  width: 48px;
  height: 48px;
  aspect-ratio: 1 / 1;
  border-radius: 12px;
  overflow: hidden;
  background: #fff;
  border: 1px solid var(--color-line);
  display: flex;
  align-items: center;
  justify-content: center;
  flex: 0 0 48px; /* prevent squeezing */
}
.device-avatar img {
  width: 100%;
  height: 100%;
  aspect-ratio: 1 / 1;
  object-fit: contain; /* do not squeeze/crop image */
  padding: 6px;
  display: block;
  background: #fff;
}
.device-fallback {
  font-size: 14px;
  font-weight: 800;
  color: var(--color-brand);
  line-height: 1;
}
.device-name {
  font-size: 0.98rem;
  color: var(--color-ink);
  line-height: 1.2;
  min-width: 0;
  overflow-wrap: anywhere;
  word-break: break-word;
  flex: 1 1 auto;
}
.devices-select-btn {
  margin-top: 10px;
  background: #fff;
  border: 1px solid var(--color-line);
  color: var(--color-brand);
  border-radius: 999px;
  padding: 10px 14px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s ease;
}
.devices-select-btn:hover {
  background: var(--color-brand-soft);
  border-color: rgba(15, 107, 104, 0.2);
}
.install-title {
  font-size: 1.45rem;
  font-weight: 800;
  color: var(--color-ink);
  margin-bottom: 6px;
  letter-spacing: 0.5px;
  text-align: center;
  line-height: 1.2;
}
.install-subtitle {
  font-size: 1.08rem;
  color: var(--color-muted);
  font-weight: 400;
  margin-bottom: 18px;
  text-align: center;
  letter-spacing: 0.1px;
}
.install-methods {
  display: flex;
  align-items: center;
  gap: 32px;
  width: 100%;
  min-height: 220px;
}
.qrcode-section, .button-section {
  flex: 1 1 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-width: 0;
}
.install-or {
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.2rem;
  color: var(--color-subtle);
  font-weight: 500;
  width: 48px;
  min-width: 48px;
  height: 100%;
  margin: 0;
  align-self: center;
}
.qrcode-title {
  width: 100%;
  font-size: 1.02rem;
  color: var(--color-muted);
  margin-bottom: 10px;
  letter-spacing: 0.2px;
  text-align: center;
}
.qrcode-container {
  position: relative;
  display: inline-block;
}

.qrcode-img {
  border-radius: var(--radius-sm);
  box-shadow: var(--shadow-sm);
  background: #fff;
  padding: 8px;
  transition: transform 0.2s ease;
}

.qrcode-img:hover {
  transform: scale(1.05);
}

.qrcode-actions {
  position: absolute;
  top: -8px;
  right: -8px;
  display: flex;
  flex-direction: column;
  gap: 4px;
  opacity: 0;
  transition: opacity 0.2s ease;
}

.qrcode-container:hover .qrcode-actions {
  opacity: 1;
}

.qrcode-action-btn {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.95);
  border: 1px solid var(--color-line);
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  font-size: 14px;
  transition: all 0.2s ease;
  backdrop-filter: blur(10px);
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.qrcode-action-btn:hover {
  background: var(--color-brand-soft);
  border-color: rgba(15, 107, 104, 0.25);
  transform: scale(1.1);
}

.qrcode-help {
  margin-top: 8px;
  text-align: center;
}

.qrcode-help-text {
  font-size: 0.85rem;
  color: var(--color-muted);
  background: var(--color-brand-soft);
  padding: 4px 8px;
  border-radius: 12px;
  border: 1px solid rgba(15, 107, 104, 0.1);
  display: inline-block;
}
.icon-download-svg {
  display: inline-block;
  vertical-align: middle;
  margin-left: 10px;
  width: 22px;
  height: 22px;
}
.button-title {
  font-size: 1.02rem;
  color: var(--color-muted);
  margin-bottom: 12px;
  letter-spacing: 0.2px;
  text-align: center;
  max-width: 220px;
}
.button-section .product-btn-download {
  width: 160px;
  max-width: 100%;
  height: 48px;
  background: #fff;
  color: var(--color-brand);
  border: 1px solid var(--color-line);
  font-weight: 500;
  font-size: 1.08rem;
  box-shadow: none;
  border-radius: 16px;
  transition: none;
}
.button-section .product-btn-download:hover {
  background: #fff;
  color: var(--color-brand-strong);
  border: 1px solid rgba(15, 107, 104, 0.2);
  box-shadow: none;
}
.unlock-section {
  width: var(--detail-content-width);
  display: flex;
  flex-direction: column;
  align-items: center;
  margin-top: 18px;
}


/* Studio-inspired preview rail and quiet content sections. */
.product-visual-wrap :deep(.product-gallery__stage) {
  position: relative;
  grid-template-columns: minmax(0, 1fr);
  grid-template-areas: 'image';
  padding: 22px;
  border: 1px solid var(--color-line);
  border-radius: 18px;
  background: #f0f3f1;
}
.product-visual-wrap :deep(.product-gallery__carousel-button) {
  position: absolute;
  top: 50%;
  width: 30px;
  height: 30px;
  transform: translateY(-50%);
  box-shadow: none;
}
.product-visual-wrap :deep(.product-gallery__carousel-button--previous) { left: 8px; }
.product-visual-wrap :deep(.product-gallery__carousel-button--next) { right: 8px; }
.product-visual-wrap :deep(.product-gallery__thumbnails) {
  padding: 2px 0 10px;
  border: 0;
  border-radius: 0;
  background: transparent;
  box-shadow: none;
  gap: 8px;
}
.product-visual-wrap :deep(.product-gallery__thumbnail-item) { flex-basis: 56px; width: 56px; }
.product-visual-wrap :deep(.product-gallery__thumbnail) { width: 56px; height: 56px; border-radius: 9px; }
.product-visual-wrap .product-btn-install {
  color: var(--color-brand-strong);
  background: transparent;
  border: 1px solid var(--color-line);
  box-shadow: none;
}
.product-visual-wrap .product-btn-install:hover { background: var(--color-brand-soft); }
.product-title { margin-top: 0; letter-spacing: -0.035em; }
.product-price { font-size: 1.6rem; color: var(--color-ink); }
.product-purchase-panel { border-bottom: 0; padding-bottom: 0; }
.product-purchase-actions { display: flex; gap: 12px; flex-wrap: wrap; }
.product-purchase-actions .product-btn { flex: 1 1 180px; width: auto; height: 48px; margin: 0; box-shadow: none; }
.product-content-heading {
  padding: 12px 0 16px;
  margin: 0 0 20px;
  border-bottom: 1px solid var(--color-line);
  color: var(--color-brand-strong);
  font-size: 0.85rem;
  font-weight: 700;
}
.product-summary { padding: 0; margin: 4px 0 8px; border: 0; background: transparent; }
.product-section-title { font-size: 1rem; margin-bottom: 12px; }
.product-tags { margin: 16px 0 0; gap: 8px; }
.product-disclosure {
  width: 100%;
  margin: 0;
  padding: 0;
  border: 1px solid var(--color-line);
  border-radius: 12px;
  background: transparent;
  box-shadow: none;
}
.product-disclosure summary {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 16px;
  padding: 18px 20px;
  list-style: none;
  cursor: pointer;
  color: var(--color-ink);
  font-size: 0.95rem;
  font-weight: 650;
}
.product-disclosure summary::-webkit-details-marker { display: none; }
.product-disclosure summary small { display: block; margin-top: 4px; color: var(--color-muted); font-size: 0.8rem; font-weight: 400; }
.disclosure-indicator { color: var(--color-brand); font-size: 1.4rem; font-weight: 400; }
.product-disclosure[open] .disclosure-indicator { transform: rotate(45deg); }
.disclosure-content { padding: 0 20px 20px; }
.install-subtitle { font-size: 0.9rem; text-align: left; }
.unlock-section { flex-direction: row; gap: 12px; margin-top: 0; }
.unlock-section .product-btn { min-height: 44px; height: auto; margin: 0; padding: 12px; border-radius: 10px; font-size: 0.85rem; box-shadow: none; }
.unlock-section .product-btn-unlock { background: var(--color-brand-soft); color: var(--color-brand-strong); }
.product-btn:focus-visible, .product-disclosure summary:focus-visible { outline: 2px solid var(--color-brand); outline-offset: 4px; }

@media (max-width: 900px) {
  .product-detail-page {
    --mobile-product-action-reserve: 84px;
    padding: 24px 20px;
    padding-bottom: calc(40px + var(--mobile-product-action-reserve) + env(safe-area-inset-bottom));
  }
  
  .product-detail-main {
    flex-direction: column;
    align-items: center;
    gap: 24px;
    max-width: 620px;
  }
  
  .product-info-wrap {
    margin-top: 0;
    align-items: center;
    min-width: 0;
    width: 100%;
    max-width: 620px;
  }
  .product-purchase-panel {
    position: static;
    width: 100%;
    padding: 0 0 24px;
  }
  .product-detail-sections {
    width: 100%;
    margin-top: 24px;
  }

  
  .product-btn {
    width: 100%;
    max-width: 100%;
  }
  .product-visual-wrap {
    position: static;
    width: 100%;
    max-width: 300px;
    min-width: 0;
  }
  
  .install-methods {
    flex-direction: column;
    gap: 18px;
    min-height: 0;
  }
  
  .qrcode-section,
  .install-or {
    display: none;
  }

  .button-section {
    width: 100%;
    min-width: 0;
  }
  
  .product-title {
    font-size: 2.2rem;
    text-align: left;
  }
  
  .product-price {
    text-align: left;
  }

  
  .product-desc {
    text-align: left;
    max-width: 100%;
  }
  .devices-header {
    align-items: center;
  }
  .current-device-support {
    max-width: 100%;
  }
  .devices-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 480px) {
  .product-detail-page {
    padding: 20px 16px;
    padding-bottom: calc(32px + var(--mobile-product-action-reserve) + env(safe-area-inset-bottom));
  }
  
  .product-detail-main {
    gap: 24px;
  }
  
  .product-visual-wrap {
    width: 100%;
    max-width: 280px;
  }
  
  .product-meta-list { gap: 16px; }
  .product-meta-item { flex-basis: 110px; }
  .product-meta-item + .product-meta-item { padding-left: 16px; }
  .product-purchase-actions { flex-wrap: nowrap; }
  .product-purchase-actions .product-btn { flex: 1 1 0; font-size: 0.85rem; }
  .product-title {
    font-size: 1.8rem;
  }
  .product-purchase-panel {
    padding: 0 0 20px;
  }
  
  .product-btn {
    height: 56px;
    font-size: 1.1rem;
  }
  
  .product-btn-unlock {
    height: 56px;
    font-size: 1.1rem;
  }
  
  .product-btn-already-purchased {
    height: 48px;
    font-size: 1rem;
  }


  
  .install-title {
    font-size: 1.25rem;
  }
  
  .qrcode-img {
    width: 100px !important;
    height: 100px !important;
  }
  
  .qrcode-actions {
    top: -6px;
    right: -6px;
  }
  
  .qrcode-action-btn {
    width: 28px;
    height: 28px;
    font-size: 12px;
  }
  
  .qrcode-help-text {
    font-size: 0.8rem;
  }
  .devices-grid {
    grid-template-columns: 1fr;
  }
  .current-device-support {
    align-items: flex-start;
    padding: 14px;
  }
  .current-device-icon {
    width: 40px;
    height: 40px;
    flex-basis: 40px;
  }
}

@media (max-width: 360px) {
  .product-detail-page {
    padding: 24px 8px;
    padding-bottom: calc(24px + var(--mobile-product-action-reserve) + env(safe-area-inset-bottom));
  }
  
  .product-visual-wrap {
    width: 100%;
  }
  
  .product-title {
    font-size: 1.6rem;
  }
  
  .product-btn {
    height: 52px;
    font-size: 1rem;
  }
  
  .product-btn-unlock {
    height: 52px;
    font-size: 1rem;
  }
  
  .product-btn-already-purchased {
    height: 44px;
    font-size: 0.95rem;
  }
}
/* Approved mobile gallery layout. */
.product-btn-install--mobile { display: none; }
@media (max-width: 900px) {
  .product-detail-page { padding: 20px 16px calc(32px + var(--mobile-product-action-reserve) + env(safe-area-inset-bottom)); background: #fdfcf9; }
  .product-detail-main { gap: 24px; }
  .product-visual-wrap { max-width: 100%; }
  .product-visual-wrap :deep(.product-gallery__stage) {
    aspect-ratio: 1; padding: 30px; border: 0; border-radius: 20px; background: #eeede9;
  }
  .product-visual-wrap :deep(.product-gallery__watchface) { border: 0; background: transparent; box-shadow: 0 12px 22px rgb(30 35 30 / 12%); }
  .product-visual-wrap :deep(.product-gallery__watchface::after) { display: none; }
  .product-visual-wrap :deep(.product-gallery__main-image .el-image__inner) { filter: none; }
  .product-visual-wrap :deep(.product-gallery__thumbnails) { padding: 4px 0; gap: 10px; scrollbar-width: none; }
  .product-visual-wrap :deep(.product-gallery__thumbnail-item) { flex: 0 0 calc((100% - 40px) / 5); width: auto; }
  .product-visual-wrap :deep(.product-gallery__thumbnail) { width: 100%; height: auto; aspect-ratio: 1; border-radius: 12px; }
  .product-btn-install--desktop { display: none; }
  .product-purchase-panel { display: grid; grid-template-columns: minmax(0, 1fr) auto; column-gap: 12px; padding-bottom: 0; }
  .product-purchase-panel > * { grid-column: 1 / -1; }
  .product-purchase-panel > .product-title { grid-column: 1; grid-row: 2; margin: 0; font-size: clamp(1.35rem, 6vw, 1.8rem); line-height: 1.2; align-self: center; }
  .product-purchase-panel > .product-price { grid-column: 2; grid-row: 2; margin: 0; font-size: 1.5rem; line-height: 1.2; align-self: center; white-space: nowrap; }
  .product-eyebrow { font-size: 10px; letter-spacing: 1.3px; margin-bottom: 12px; }
  .product-tags { margin-top: 18px; gap: 8px; }
  .product-tag { padding: 5px 12px; background: #efeeeb; font-size: 13px; }
  .product-btn-install--mobile { display: flex; gap: 10px; height: 48px; margin: 0; border: 1px solid var(--color-brand); border-radius: 12px; color: var(--color-brand); background: transparent; font-size: 1rem; box-shadow: none; }
  .product-btn-install--mobile .btn-icon { margin: 0; }
  .product-purchase-actions { display: none; }
  .product-activated-panel { margin-top: 16px; }
}
.face-heading, .device-check { display:flex; align-items:center; justify-content:space-between; gap:8px; }
.device-check { width:100%; margin:12px 0; background:#eaf4ed; color:#22583b; padding:10px 14px; border-radius:12px; min-height:44px; border:0; text-align:left; font-size:14px; cursor:pointer; }
.device-check.unlisted { background:#fff2da; color:#7e480c; }
</style> 
