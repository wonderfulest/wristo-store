<template>
  <div class="discovery">
    <h1 class="sr-only">Wristo · {{ t('home.catalogTabs') }}</h1>
    <section
      v-if="banners.length"
      class="spotlight"
      :data-count="visibleBanners.length"
      :aria-label="t('home.featured')"
      @mouseenter="paused = true"
      @mouseleave="paused = false"
      @focusin="paused = true"
      @focusout="paused = false"
      @touchstart="start = $event.touches[0]?.clientX ?? 0"
      @touchend="swipe($event)"
    >
      <RouterLink v-for="(face, slot) in visibleBanners" :key="slot" :to="addLocaleToPath('/app/' + face.appId, locale)">
        <img :src="face.bannerImageUrl" :alt="face.name" />
      </RouterLink>
      <div class="controls">
        <button v-if="banners.length > 1" :aria-label="t('creators.previous')"  @click="advance(-1)">‹</button>
        {{ t('home.featured') }} · {{ String(index + 1).padStart(2, '0') }} / {{ String(banners.length).padStart(2, '0') }}
        <button v-if="banners.length > 1" :aria-label="t('creators.next')"  @click="advance(1)">›</button>
      </div>
    </section>
    <div v-else-if="loading" class="banner-placeholder" aria-hidden="true"></div>
    <HomeIntro />
    <template v-for="row in sections" :key="row?.key ?? 'services'">
      <HomePromotions v-if="!row" />
      <section v-else class="collection storefront-container">
        <header>
          <img v-if="row.category?.image" :src="row.category.image" alt="" />
          <h2>{{ row.category?.name ?? t(row.title) }}</h2>
          <RouterLink v-if="row.category" :to="addLocaleToPath(row.category.tagSlug
            ? '/explore/tag/' + encodeURIComponent(row.category.tagSlug)
            : '/categories/' + encodeURIComponent(row.category.slug), locale)">
            {{ t('recommendations.viewMore') }} ›
          </RouterLink>
          <button :aria-label="t('creators.previous')" @click="scrollRail($event, -1)">‹</button>
          <button :aria-label="t('creators.next')" @click="scrollRail($event, 1)">›</button>
        </header>
        <div class="rail" tabindex="0" :aria-label="row.category?.name ?? t(row.title)">
          <div v-for="product in row.products" :key="product.appId">
            <ProductCard showcase :product="product" />
            <FacePreference v-if="product.visualPreference && user.token" :product="product" />
          </div>
        </div>
      </section>
    </template>
    <button v-if="error" class="retry" @click="retry++">{{ t('recommendations.retry') }}</button>
  </div>
</template>

<script setup lang="ts">
import { computed, onUnmounted, ref, watch } from 'vue'
import { useI18n } from '@/i18n'
import { useUserStore } from '@/store/user'
import { addLocaleToPath } from '@/store/locale'
import { hasPremiumEntitlement } from '@/utils/entitlements'
import { selectedDevice } from '@/composables/selectedDevice'
import ProductCard from '@/components/ProductCard.vue'
import FacePreference from '@/components/storefront/FacePreference.vue'
import HomePromotions from './HomePromotions.vue'
import HomeIntro from './HomeIntro.vue'
import { loadHome } from '../loadHome'

const user = useUserStore()
const { t, locale } = useI18n()
const data = ref<Awaited<ReturnType<typeof loadHome>>>()
const rows = computed(() => data.value?.rows ?? [])

const banners = computed(() => data.value?.banners ?? [])
const index = ref(0)
const visibleBanners = computed(() =>
  [...banners.value.slice(index.value), ...banners.value.slice(0, index.value)].slice(0, 3),
)
const sections = computed(() => [...rows.value.slice(0, 1), null, ...rows.value.slice(1)])
function scrollRail(event: MouseEvent, direction: number) {
  const rail = (event.currentTarget as HTMLElement).closest('header')?.nextElementSibling
  if (rail) rail.scrollBy({ left: direction * rail.clientWidth, behavior: 'smooth' })
}
const paused = ref(false)
let start = 0
function advance(step: number) {
  const n = banners.value.length
  if (n) index.value = (index.value + step + n) % n
}
function swipe(event: TouchEvent) {
  const dx = (event.changedTouches[0]?.clientX ?? start) - start
  if (Math.abs(dx) > 45) advance(dx < 0 ? 1 : -1)
}
const timer = window.setInterval(() => {
  if (!paused.value && !document.hidden && !window.matchMedia('(prefers-reduced-motion: reduce)').matches)
    advance(1)
}, 5000)
onUnmounted(() => clearInterval(timer))
const retry = ref(0)
const loading = ref(false)
const error = ref(false)
watch(
  [() => selectedDevice.value?.id ?? user.userInfo?.device?.id ?? 0, () => hasPremiumEntitlement(user.userInfo), () => user.token, locale, retry],
  async ([device, member, token, lang], _, cleanup) => {
    const controller = new AbortController()
    cleanup(() => controller.abort())
    error.value = false
    loading.value = true
    data.value = undefined
    index.value = 0
    try {
      const result = await loadHome(device, member, token, lang, controller.signal, (banners) => {
        if (!controller.signal.aborted) data.value = { banners, rows: [], error: false }
      })
      if (controller.signal.aborted) return
      data.value = result
      error.value = result.error
    } catch {
      if (!controller.signal.aborted) error.value = true
    } finally {
      if (!controller.signal.aborted) loading.value = false
    }
  },
  { immediate: true },
)

</script>

<style scoped>
.discovery { --axis: min(var(--home-content-width), calc(100% - 2 * var(--home-gutter))); }
.sr-only { position:absolute; clip-path:inset(50%); width:1px; height:1px; overflow:hidden; }
.banner-placeholder {
  width: var(--axis);
  aspect-ratio: 2.74;
  background: #f4f5ef;
  margin: 24px auto 0;
  border-radius: 17px;
}
.spotlight {
  position: relative;
  width: var(--axis);
  display: grid;
  grid-template-columns: 2.06fr 1fr;
  gap: 14px;
  margin: 24px auto 0;
}
.spotlight a {
  position: relative;
  overflow: hidden;
  border-radius: 17px;
  background: #153632;
  aspect-ratio: 1.83;
}
.spotlight a:first-child {
  grid-row: span 2;
  aspect-ratio: auto;
}
.spotlight[data-count='1'] {
  max-width: 820px;
  grid-template-columns: 1fr;
}
.spotlight[data-count='2'] {
  grid-template-columns: 1fr 1fr;
}
.spotlight:not([data-count='3']) a:first-child {
  grid-row: auto;
  aspect-ratio: 1.83;
}
.spotlight img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.controls {
  position: absolute;
  bottom: 16px;
  left: 16px;
  display: flex;
  align-items: center;
  min-height: 34px;
  padding: 0 6px;
  border-radius: 24px;
  background: #101b19bd;
  border: 1px solid #ffffff40;
  color: white;
  font-size: 12px;
}
.controls button,
.collection button {
  box-sizing: border-box;
  display: inline-grid;
  place-items: center;
  padding: 0;
  min-width: 0;
  border: 0;
  background: none;
  color: inherit;
  font: 22px Arial;
  width: 34px;
  height: 34px;
  cursor: pointer;
}
@media(max-width:760px){
  .spotlight {
    grid-template-columns: 1fr 1fr;
    gap: 8px;
    margin-top: 15px;
  }
  .spotlight[data-count='3'] a:first-child {
    grid-column: span 2;
    grid-row: auto;
    aspect-ratio: 1.83;
  }
  .spotlight a {
    border-radius: 11px;
  }
  .spotlight[data-count='3'] .controls {
    grid-area: 1/1/2/3;
  }
  .controls {
    bottom: 9px;
    left: 10px;
    font-size: 10px;
    min-height: 28px;
  }
}

.collection { margin: 32px auto; }
header { display:flex; align-items:center; gap:10px; margin-bottom:14px; color:#152c29; }
header img { width:32px; height:32px; border-radius:50%; }
h2 { margin:0 auto 0 0; font-size:24px; line-height:1.2; overflow-wrap:anywhere; }
header a { color:#246354; font-size:14px; white-space:nowrap; }
.collection button { border:1px solid #d4ded6; border-radius:50%; flex:none; }
.collection button:hover { background:#e0e9df; }
.rail { display:grid; grid-auto-flow:column; grid-auto-columns:max(176px, calc((100% - 70px)/6)); gap:14px; overflow-x:auto; scroll-snap-type:x proximity; scrollbar-width:none; padding-block:4px; }
.rail > div { min-width:0; scroll-snap-align:start; }
.rail :deep(.product-card.showcase) { height:auto; }
.retry { display:block; margin:16px auto; }
@media(max-width:640px){
  .collection { margin:20px auto; }
  .rail { grid-auto-columns:45.5%; gap:10px; }
  h2 { font-size:18px; }
  header { gap:6px; }
  header img { width:24px; height:24px; }
  header a { font-size:12px; }
}
</style>
