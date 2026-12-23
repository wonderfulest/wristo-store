<script lang="ts">
// Keep only the last browse entry so Vue Router can restore a deep scroll position.
let previous: {
  position: number
  url: string
  device?: number
  faces: ProductBaseVO[]
  page: number
  more: boolean
  scanned: number
  interests: string
} | undefined
</script>

<script setup lang="ts">
import HeroThumbnail from '@/components/HeroThumbnail.vue'
import { ElDrawer } from 'element-plus'
import 'element-plus/es/components/drawer/style/css'
import WristoDialog from "@/components/overlay/WristoDialog.vue"
import { computed, ref, watch, onBeforeUnmount, onMounted, nextTick } from 'vue'
import { useRoute, useRouter, onBeforeRouteLeave } from 'vue-router'
import { getProductsByCategory, getProductRecommendations, getProductTagTree, getProductsByTag, type ProductTagTreeNode } from '@/api/product'
import type { ProductBaseVO } from '@/types'
import { useI18n } from '@/i18n'
import { addLocaleToPath } from '@/store/locale'
import { useProductStore } from '@/store/product'
import { useUserStore } from '@/store/user'
import { library } from '@/composables/watchLibrary'
import { selectedDevice } from '@/composables/selectedDevice'
import { useProductLocalization } from '@/composables/useProductLocalization'
import { blend, matchesPrice, pickSeeds, prices } from '@/utils/discovery'
import { getProductImageUrl } from '@/utils/productImage'
import StoreIcon from '@/components/storefront/StoreIcon.vue'
import FaceFilters, { type Filters } from './FaceFilters.vue'
import ProductCard from '@/components/ProductCard.vue'
import DeviceSelector from '@/components/DeviceSelector.vue'
import ProductGridSkeleton from '@/components/storefront/ProductGridSkeleton.vue'

const { t, locale } = useI18n()
const route = useRoute()
const router = useRouter()
const catalog = useProductStore()
const user = useUserStore()
const localized = useProductLocalization()
const device = computed(() => selectedDevice.value || user.userInfo?.device)
const selecting = ref(false)
const personal = computed(() => route.query.view === 'personal')
const slug = computed(() => typeof route.query.category === 'string' ? route.query.category : 'whole')
const order = computed(() => route.query.sort === 'newest' ? 'createdAt:desc' :
  route.query.sort === 'rating' ? 'rating:desc,download:desc' : 'download:desc')
const price = computed(() => prices.find(item => item === route.query.price) || 'any')
const tag = computed(() => !personal.value && slug.value.startsWith('tag:') ? slug.value.slice(4) : '')
const groups = ref<ProductTagTreeNode[]>([])
const tagsFailed = ref(false)
async function loadTags() {
  tagsFailed.value = false
  try { groups.value = await getProductTagTree() }
  catch { tagsFailed.value = true }
}
watch(personal, active => {
  if (!active && !groups.value.length) void loadTags()
}, { immediate: true })
const categories = computed(() => catalog.visibleSeriesList.filter(item => item.isActive !== 0))
const faces = ref<ProductBaseVO[]>([])
const scanned = ref(0)
const busy = ref(false)
const more = ref(true)
const failed = ref(false)
let page = 1
let version = 0

// Freeze the starting interests while users save or remove items on this page.
const seeds = ref(pickSeeds(library.saved.value, library.recent.value))
let known = new Set<number>()
const personalized = computed(() => personal.value && seeds.value.length > 0)

const defaults: Filters = { category:'whole', price:'any', sort:'popular', fresh:false }
const filters = computed<Filters>(() => ({
  category:slug.value, price:price.value, fresh:route.query.fresh === '1',
  sort:order.value === 'createdAt:desc' ? 'newest' : order.value.startsWith('rating') ? 'rating' : 'popular',
}))
const draft = ref<Filters>({...defaults})
const sheet = ref(false)
const collections = ref(false)
const featured = computed(() => personal.value ? faces.value[0] : null)
const results = computed(() => personal.value ? faces.value.slice(1) : faces.value)
const activeName = computed(() => {
  if (tag.value) {
    const item = groups.value.flatMap(group => group.children).find(item => item.slug === tag.value)
    return locale.value === 'zh' ? item?.nameZh || item?.name : item?.name
  }
  return categories.value.find(item => item.slug === slug.value)?.name
})
onMounted(() => {
  if (!catalog.seriesList.length) void catalog.getSeries().catch(() => {})
})
function apply(value: Filters) {
  sheet.value = false
  collections.value = false
  router.replace({ query:{
    view:personal.value ? 'personal' : undefined,
    category:value.category === 'whole' ? undefined : value.category,
    price:value.price === 'any' ? undefined : value.price,
    fresh:value.fresh ? '1' : undefined,
    sort:value.sort === 'popular' ? undefined : value.sort,
  } })
}
function setSort(sort:string) {
  apply({...filters.value, sort, price:price.value === 'free' ? 'any' : price.value})
}
function openFilters(section = '') {
  draft.value = {...filters.value}
  sheet.value = true
  focusSection = section
}
let focusSection = ''
function scrollFilters() {
  if (focusSection) nextTick(() => document.querySelector('.face-filter-sheet [data-part=' + focusSection + ']')?.scrollIntoView({block:'nearest'}))
}

async function fetchPage(index: number) {
  if (personalized.value) {
    return Promise.all(seeds.value.map(seed => getProductRecommendations(seed.appId, index, 12)))
  }
  if (tag.value) {
    return [await getProductsByTag(tag.value, order.value === 'createdAt:desc' ? 'latest' : 'popular', index, 24)]
  }
  return [await getProductsByCategory(personal.value ? 'whole' : slug.value, index, 24,
    personal.value ? 'download:desc' : order.value)]
}

async function load() {
  if (busy.value || !more.value) return
  const id = version
  busy.value = true
  failed.value = false
  const start = faces.value.length
  try {
    // Bound sparse-filter requests. Offer another batch until all source pages are checked.
    for (let batch = 0; batch < 3 && more.value; batch++) {
      const pages = await fetchPage(page)
      if (id !== version) return
      const items = blend(pages.map(result => result.list || []), personal.value || route.query.fresh === '1' ? known : new Set<number>())
      const seen = new Set(faces.value.map(face => face.appId))
      faces.value.push(...items.filter(face => !seen.has(face.appId) && matchesPrice(face.price, price.value)))
      scanned.value += pages.reduce((count, result) => count + result.list.length, 0)
      more.value = pages.some(result => result.pages > page)
      page++
      if (faces.value.length - start >= 12) break
    }
  } catch {
    if (id === version) failed.value = true
  } finally {
    if (id === version) busy.value = false
  }
}
const position = history.state?.position
const interests = () => personal.value || route.query.fresh === '1' ? [...known].join(',') : ''
onBeforeRouteLeave(() => {
  if (!faces.value.length || typeof position !== 'number') return
  previous = {
    position, url: route.fullPath, device: device.value?.id, faces: faces.value,
    page, more: more.value, scanned: scanned.value, interests: interests(),
  }
})
watch([() => route.fullPath, () => device.value?.id], () => {
  version++
  seeds.value = pickSeeds(library.saved.value, library.recent.value)
  known = new Set([...library.saved.value, ...library.recent.value].map(item => item.appId))
  const saved = previous
  previous = undefined
  if (saved && saved.position === position && saved.url === route.fullPath &&
      saved.device === device.value?.id && saved.interests === interests()) {
    faces.value = saved.faces
    scanned.value = saved.scanned
    more.value = saved.more
    page = saved.page
    return
  }
  page = 1
  faces.value = []
  scanned.value = 0
  more.value = true
  busy.value = false
  void load()
}, { immediate: true })
onBeforeUnmount(() => version++)
</script>

<template>
  <section class="explore">
    <div class="title">
      <h1 v-if="personal">{{ t('discover.personal') }}</h1>
      <h1 v-else><span class="wide">{{ t('discover.title') }}</span><span class="compact">{{ t('shopUI.explore') }}</span></h1>
      <button class="device" @click="selecting=true"><StoreIcon name="watch" :size="17"/>{{ device?.displayName || t('device.select') }}<StoreIcon name="down" :size="13"/></button>
    </div>
    <div class="shop">
      <aside>
        <div class="side-heading"><StoreIcon name="filter"/>{{ t('discover.filters') }}<button @click="apply(defaults)">{{ t('shopUI.reset') }}</button></div>
        <FaceFilters :value="filters" :device="device?.displayName" :groups="groups" :personal="personal" @choose="selecting=true" @update="apply"/>
      </aside>
      <div class="catalog">
        <div v-if="!personal" class="tabs">
          <button v-for="sort in ['popular','newest']" :key="sort" :class="{on:filters.sort===sort && price!=='free'}" @click="setSort(sort)">
            {{ t(sort==='popular' ? 'home.catalogPopular' : 'shopUI.new') }}
          </button>
          <button :class="{on:price==='free'}" @click="apply({...filters,price:price==='free'?'any':'free'})">{{ t('discover.free') }}</button>
          <button @click="collections=true">{{ t('shopUI.collections') }}</button>
        </div>
        <div v-if="!personal" class="bar">
          <button class="pill" @click="openFilters()"><StoreIcon name="filter" :size="17"/>{{ t('discover.filters') }}</button>
          <button v-for="section in ['style','color','price']" :key="section" class="pill" @click="openFilters(section)">{{ t('shopUI.'+section) }}<StoreIcon name="down" :size="13"/></button>
        </div>
        <div v-if="slug!=='whole'||price!=='any'||filters.fresh||filters.sort==='rating'" class="applied">
          <button v-if="slug!=='whole'" @click="apply({...filters,category:'whole'})">{{ activeName || tag || slug }} ×</button>
          <button v-if="price!=='any'" @click="apply({...filters,price:'any'})">{{ t('discover.'+price) }} ×</button>
          <button v-if="filters.fresh" @click="apply({...filters,fresh:false})">{{ t('discover.fresh') }} ×</button>
          <button v-if="filters.sort==='rating'" @click="setSort('popular')">{{ t('category.sortTopRated') }} ×</button>
        </div>
        <button v-if="tagsFailed && !personal" @click="loadTags">{{ t('tags.explore') }} · {{ t('search.retry') }}</button>
        <template v-if="featured">
          <RouterLink class="hero" :to="addLocaleToPath('/app/'+featured.appId,locale)">
            <svg class="topo" viewBox="0 0 360 296" aria-hidden="true">
              <path v-for="i in 38" :key="i" :d="'M-20 '+(145+i*6)+' C84 '+(240+i*3)+' 130 '+(95+i*9)+' 210 '+(98+i*6)+' S315 '+(i*8-26)+' 400 '+(i*8+2)" fill="none" stroke="#acdbca" opacity=".27" stroke-width=".65"/>
            </svg>
            <div class="copy">
              <div class="kicker"><StoreIcon name="spark" :size="15"/>{{ t('shopUI.pick') }}</div>
              <h2>{{ localized(featured).name }}</h2>
              <span v-if="featured.price != null">{{ featured.price===0 ? t('discover.free') : '$'+Number(featured.price).toFixed(2) }}</span>
              <b>{{ t('shopUI.view') }} <StoreIcon name="arrow" :size="16"/></b>
            </div>
            <HeroThumbnail v-if="getProductImageUrl(featured)" :src="getProductImageUrl(featured)" alt="" />
          </RouterLink>
          <div class="reason">
            <template v-if="personalized">
              {{ t('shopUI.inspired') }}
              <RouterLink v-for="seed in seeds" :key="seed.appId" :to="addLocaleToPath('/app/'+seed.appId,locale)">
                <HeroThumbnail v-if="seed.imageUrl" :src="seed.imageUrl" alt="" />{{ localized(seed).name }}
              </RouterLink>
            </template>
            <template v-else>{{ t('discover.start') }}</template>
          </div>
          <div class="sub">{{ t('shopUI.more') }}<button :aria-label="t('discover.filters')" @click="openFilters()"><StoreIcon name="filter"/></button></div>
        </template>
        <div v-if="results.length" class="results">
          <ProductCard v-for="face in results" :key="face.appId" showcase :product="face" />
        </div>
        <ProductGridSkeleton v-if="busy && !faces.length" :count="8" class="results" />
        <p v-else-if="!faces.length && !failed">{{ t(more ? 'category.noMatches' : 'discover.empty') }}</p>
        <footer>
          <p v-if="price!=='any'||filters.fresh" role="status">{{ t('discover.count',{count:faces.length,scanned}) }}</p>
          <p v-if="failed" role="alert">{{ t('search.error') }}</p>
          <button v-if="more || failed" :disabled="busy" @click="load">{{ t(busy?'home.loadingMore':failed?'search.retry':'discover.more') }}</button>
        </footer>
      </div>
    </div>
    <el-drawer v-model="sheet" append-to-body destroy-on-close class="face-filter-sheet" direction="btt"
      size="auto" :title="t('discover.filters')" @opened="scrollFilters">
      <FaceFilters :value="draft" :device="device?.displayName" :groups="groups" :personal="personal" @choose="selecting=true" @update="draft=$event"/>
      <template #footer>
        <div class="apply-row">
          <button @click="draft={...defaults}">{{ t('shopUI.reset') }}</button>
          <button @click="apply(draft)">{{ t('shopUI.results') }} <StoreIcon name="arrow" :size="17"/></button>
        </div>
      </template>
    </el-drawer>
    <WristoDialog sheet v-model="collections" width="min(520px,94vw)" :title="t('shopUI.collections')">
      <div class="collection-list">
        <button @click="apply({...filters,category:'whole'})">{{ t('discover.all') }}</button>
        <button v-for="item in categories" :key="item.id" @click="apply({...filters,category:item.slug})">{{ item.name }}</button>
        <template v-for="group in groups" :key="group.slug">
          <h3>{{ locale==='zh' ? group.nameZh || group.name : group.name }}</h3>
          <button v-for="item in group.children" :key="item.slug" @click="apply({...filters,category:'tag:'+item.slug,sort:filters.sort==='rating'?'popular':filters.sort})">
            {{ locale==='zh' ? item.nameZh || item.name : item.name }}
          </button>
        </template>
      </div>
    </WristoDialog>
    <DeviceSelector v-model="selecting"/>
  </section>
</template>

<style scoped>
.explore{max-width:1284px;width:92%;margin:auto;padding-bottom:50px;line-height:1.25}
.title,.tabs,.bar,.pill,.device,.side-heading,.apply-row,.apply-row button,.applied,.sub,.hero,.kicker,.copy b,.reason,.reason a,.collection-list{display:flex;align-items:center;gap:8px}
.title,.tabs,.bar,.sub{justify-content:space-between}
.title{min-height:123px}
h1{font:650 48px/1.1 "Helvetica Neue",Arial;letter-spacing:-2px;color:#181c1b;margin:0}
button,a{color:inherit;font:inherit;text-decoration:none;background:none;padding:0;border:0}
button:hover{color:#006d53}
.shop{display:grid;grid-template-columns:258px minmax(0,1fr);gap:48px}
.side-heading{font-size:20px;font-weight:650;letter-spacing:-.6px;height:43px;border-bottom:1px solid #e7e8e6;align-items:flex-start}
.side-heading button{margin-left:auto;font-size:14px;color:#006c57;font-weight:500}
.tabs{border-bottom:1px solid #e7e8e6;gap:36px;justify-content:flex-start;margin-bottom:26px;overflow:auto}
.tabs button{white-space:nowrap;border-radius:0;min-height:43px;font-size:17px;font-weight:500;color:#686d6a;padding-bottom:14px;border-bottom:2px solid transparent}
.tabs .on{border-color:#181c1b;color:#181c1b;font-weight:650}
.bar,.device,.sub button,.compact{display:none}
.results{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:30px 22px}
.applied,.collection-list{flex-wrap:wrap}
.applied{margin-bottom:15px}
.applied button,.collection-list button{padding:9px 14px;border-radius:22px;background:#edf3ef;color:#244b3c;font-size:14px}
.collection-list{max-height:60vh;overflow:auto}
.collection-list h3{width:100%;margin:12px 0 2px}
.hero{isolation:isolate;position:relative;overflow:hidden;justify-content:space-between;border-radius:21px;padding:28px 6%;min-height:260px;color:white;background:radial-gradient(ellipse at 84% 39%,#40736f,#143e40 47%,#0c2b30 100%)}
.topo{position:absolute;width:100%;bottom:-15%;left:0;z-index:-1}
.hero img{width:47%;max-width:285px;aspect-ratio:1;object-fit:cover;border-radius:50%;box-shadow:0 13px 25px #041b239e}
.copy{min-width:0}
.kicker{font-size:11px;letter-spacing:1.5px;text-transform:uppercase;font-weight:700;color:#bbecda}
.copy h2{font:500 clamp(36px,5vw,62px)/1 Baskerville,Georgia,serif;color:white;margin:16px 0 10px;letter-spacing:-1.4px;overflow-wrap:anywhere}
.copy span{font-size:15px;color:#deebe6}
.copy b{width:fit-content;background:white;color:#181c1b;font-size:13px;border-radius:30px;margin-top:18px;padding:12px 16px}
.reason{flex-wrap:wrap;font-size:13px;color:#69716e;padding:16px 0;border-bottom:1px solid #e7e8e6}
.reason a{color:#263934;font-weight:550;overflow-wrap:anywhere}
.reason img{width:28px;border-radius:50%}
.sub{font-size:22px;font-weight:600;letter-spacing:-.7px;margin:23px 0 16px}
footer{text-align:center;margin-top:28px;font-size:14px}
footer button,.apply-row button:last-child{background:#006e57;color:white;padding:16px 24px;border-radius:30px;font-weight:600}
.apply-row{gap:32px;font-size:16px;color:#181c1b}
.apply-row button:first-child{text-decoration:underline}
.apply-row button:last-child{flex:1;justify-content:center}
:global(.el-drawer.face-filter-sheet){border-radius:28px 28px 0 0;max-height:92dvh;font-family:"Helvetica Neue",Arial,sans-serif}
:global(.face-filter-sheet .el-drawer__header){margin:0;color:#181c1b;padding:24px 22px 0}
:global(.face-filter-sheet .el-drawer__title){font-size:25px;font-weight:650;letter-spacing:-.8px}
:global(.face-filter-sheet .el-drawer__body){padding:0 22px 10px}
:global(.face-filter-sheet .el-drawer__footer){padding:18px 22px calc(18px + env(safe-area-inset-bottom));border-top:1px solid #e7e8e6}
@media(max-width:1100px){.results{grid-template-columns:repeat(3,minmax(0,1fr))}.shop{gap:26px;grid-template-columns:220px minmax(0,1fr)}}
@media(max-width:850px){
  aside,.wide{display:none}.compact{display:inline}.shop{display:block}.explore{width:auto;padding-inline:19px}
  .title{min-height:82px}h1{font-size:36px;letter-spacing:-1.8px}
  .device,.pill{display:flex;border-radius:22px;font-weight:500;gap:6px;font-size:13px;padding:0 12px;min-height:35px;border:1px solid #dfe2e0;justify-content:center;text-align:center;white-space:nowrap}
  .device{background:#f2f5f3;border:0;padding:6px 10px;color:#2c4038;white-space:normal;max-width:48%}
  .tabs{margin-bottom:0;gap:16px;justify-content:space-between}.tabs button{font-size:14px;min-height:38px;padding-bottom:13px}
  .bar{display:flex;min-height:70px;overflow:auto}.pill:first-child{background:#1d2522;border-color:#1d2522;color:white}
  .sub button{display:grid;place-items:center;width:36px;height:36px}
  .results{gap:20px 14px}
}
@media(max-width:600px){
  .results{grid-template-columns:repeat(2,minmax(0,1fr))}
  .hero{padding:22px 12px 22px 20px;min-height:244px}
  .hero img{width:56%}.copy h2{font-size:clamp(28px,9vw,41px)}
  .kicker{font-size:10px;letter-spacing:1px}.copy b{padding:11px 12px}
}
@media(max-width:370px){.explore{padding-inline:12px}.pill{padding:0 8px}.tabs,.bar{gap:6px}.tabs button{font-size:13px}.hero img{width:47%}}
</style>
