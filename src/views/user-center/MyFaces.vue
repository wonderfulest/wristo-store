<script setup lang="ts">
import HeroThumbnail from '@/components/HeroThumbnail.vue'
import { computed, ref, watch } from 'vue'
import { getActivations } from '@/api/activations'
import { getPurchaseRecords } from '@/api/pay'
import { useUserStore } from '@/store/user'
import { useI18n } from '@/i18n'
import { addLocaleToPath } from '@/store/locale'
import { selectedDevice } from '@/composables/selectedDevice'
import { useProductLocalization } from '@/composables/useProductLocalization'
import { getProductImageUrl } from '@/utils/productImage'
import { hasPremiumEntitlement } from '@/utils/entitlements'
import { buildSsoLoginUrl } from '@/utils/ssoRedirect'
import { useRoute, useRouter } from 'vue-router'
import { library, removeFace } from '@/composables/watchLibrary'
import StoreIcon from '@/components/storefront/StoreIcon.vue'
import DeviceSelector from '@/components/DeviceSelector.vue'


const { t, locale } = useI18n()
const user = useUserStore()
const loggedIn = computed(() => Boolean(user.token && user.userInfo))
const path = (value: string) => addLocaleToPath(value, locale.value)
const localized = useProductLocalization()
defineEmits<{settings:[]}>()
const route = useRoute()
const router = useRouter()
const open = ref(false)
const device = computed(() => selectedDevice.value || user.userInfo?.device)
const name = computed(() => user.userInfo?.nickname || user.userInfo?.username || user.userInfo?.email || '')
const initials = computed(() => name.value.split(/\s+/).map(part=>part[0]).join('').slice(0,2).toUpperCase())
const tabs = ['purchases','activations','saved'] as const
const current = computed(() => {
  const shelf = route.query.shelf
  if (shelf === 'recent' || shelf === 'saved') return shelf
  return shelf === 'purchases' ? 'purchases' : 'activations'
})
const local = computed(() => current.value === 'saved' || current.value === 'recent')
const expanded = ref(false)
function show(shelf:string) {
  router.replace({ query: { shelf } })
}
const labels = { purchases:'shopUI.purchased', activations:'shopUI.activated', saved:'library.saved', recent:'library.recent' }
type Entry = { id: number; appId?: number; name: string; image?: string | null; device?: string }
const entries = ref<Entry[]>([])
const busy = ref(false)
const failed = ref(false)
const retry = ref(0)
watch([current, () => user.userInfo?.id, loggedIn, retry, locale], async (_, __, cleanup) => {
  let stale = false
  cleanup(() => { stale = true })
  entries.value = []
  failed.value = false
  busy.value = false
  expanded.value = false
  if (!loggedIn.value || local.value) return
  busy.value = true
  try {
    const results: Entry[] = current.value === 'activations'
      ? (await getActivations()).map(item => ({
          id: item.id, appId: item.appId, name: item.productName || '#' + item.appId,
          image: item.imageUrl, device: item.deviceName,
        }))
      : (await getPurchaseRecords()).filter(item => item.status === 1).map(item => ({
          id: item.id, appId: item.isBundle ? undefined : item.product?.appId || item.appId,
          name: item.isBundle ? item.bundle?.bundleName || t('nav.purchases') :
            localized(item.product || {}).name || '#' + item.appId,
          image: item.isBundle ? null : getProductImageUrl(item.product),
        }))
    if (!stale) entries.value = results
  } catch {
    if (!stale) failed.value = true
  } finally {
    if (!stale) busy.value = false
  }
}, { immediate: true })

const rows = computed<Entry[]>(() => {
  const key = current.value
  if (key === 'saved' || key === 'recent') {
    return library[key].value.map(face=>({ id:face.appId, appId:face.appId, name:localized(face).name, image:face.imageUrl }))
  }
  return entries.value
})
</script>

<template>
  <section class="my-faces">
    <header>
      <h1>{{ t('discover.center') }}</h1>
      <button :aria-label="t('shopUI.settings')" @click="$emit('settings')"><StoreIcon name="settings" :size="23"/></button>
    </header>
    <div v-if="loggedIn" class="person">
      <img v-if="user.userInfo?.avatar" :src="user.userInfo.avatar" alt=""/>
      <b v-else>{{ initials }}</b>
      <div>{{ name }}<small>{{ user.userInfo?.email }}</small></div>
      <em v-if="hasPremiumEntitlement(user.userInfo)">{{ t('nav.premium') }}</em>
    </div>
    <a v-else class="guest" :href="buildSsoLoginUrl('store')">{{ t('nav.signIn') }} →<small>{{ t('discover.loginHint') }}</small></a>
    <button class="watch" @click="open=true">
      <img v-if="device?.imageUrl" :src="device.imageUrl" alt="" />
      <StoreIcon v-else name="watch" :size="76" />
      <span>{{ t('shopUI.myDevice') }}</span>
      <strong>{{ device ? (/^Garmin/i.test(device.displayName) ? device.displayName : 'Garmin '+device.displayName) : t('device.select') }}</strong>
      <small>{{ t(device ? 'shopUI.change' : 'product.selectYourDevice') }} <StoreIcon name="down" :size="13"/></small>
    </button>
    <DeviceSelector v-model="open"/>
    <div class="sub">
      <h2>{{ t('discover.mine') }}</h2>
      <RouterLink v-if="!local && loggedIn" :to="path(current==='purchases'?'/user/purchase-records':'/user/activation-records')">{{ t('shopUI.viewAll') }} <StoreIcon name="right" :size="13"/></RouterLink>
      <button v-else-if="rows.length>3 && !expanded" @click="expanded=true">{{ t('shopUI.viewAll') }} <StoreIcon name="right" :size="13"/></button>
    </div>
    <div class="switch">
      <button v-for="key in tabs" :key="key" type="button" :aria-pressed="current===key" @click="show(key)">{{ t(labels[key]) }}</button>
    </div>
    <small v-if="local">{{ t(labels[current]) }} · {{ t('library.local') }}</small>
    <p v-if="busy" role="status">{{ t('search.loading') }}</p>
    <button v-else-if="failed" @click="retry++">{{ t('search.error') }} · {{ t('search.retry') }}</button>
    <a v-else-if="!local && !loggedIn" class="manage" :href="buildSsoLoginUrl('store')">{{ t('nav.signIn') }} →</a>
    <p v-else-if="!rows.length">{{ t(current==='saved'?'library.saveHint':current==='recent'?'library.recentHint':current==='purchases'?'discover.noPaid':'discover.noActive') }}</p>
    <div v-for="entry in rows.slice(0, expanded ? rows.length : 3)" :key="entry.id" class="row">
      <RouterLink :to="path(entry.appId ? '/app/'+entry.appId : '/user/purchase-records')">
        <HeroThumbnail v-if="entry.image" :src="entry.image" alt="" />
        <StoreIcon v-else name="watch" :size="36"/>
        <div>{{ entry.name }}<small v-if="entry.device">{{ entry.device }} · {{ t('shopUI.activated') }}</small></div>
        <StoreIcon v-if="!local" name="right" :size="15"/>
      </RouterLink>
      <button v-if="local" :aria-label="t('library.remove')+' '+entry.name" @click="removeFace(current==='saved'?'saved':'recent',entry.id)"><StoreIcon name="close" :size="17"/></button>
    </div>
    <RouterLink class="manage" :to="path('/activate')"><StoreIcon name="code"/>{{ t('activations.activate') }}<StoreIcon name="right" :size="16"/></RouterLink>
    <RouterLink v-if="loggedIn" class="manage" :to="path('/user/purchase-records')"><StoreIcon name="receipt"/>{{ t('shopUI.orders') }}<StoreIcon name="right" :size="16"/></RouterLink>
    <button class="manage" @click="show('recent')"><StoreIcon name="clock"/>{{ t('library.recent') }}<StoreIcon name="right" :size="16"/></button>
  </section>
</template>

<style scoped>
.my-faces{color:#181c1b;line-height:1.25;text-align:left}
header,.person,.row,.row a,.manage,.sub,.switch,.sub a,button,.watch small{display:flex;align-items:center;gap:12px}
header,.sub,.switch{justify-content:space-between}
header{height:82px}
h1,h2{font-family:"Helvetica Neue",Arial,sans-serif;font-weight:650;color:inherit;line-height:1.1;margin:0}
h1{font-size:36px;letter-spacing:-1.8px}
h2{font-size:22px;letter-spacing:-.7px}
button,a{background:none;color:inherit;text-decoration:none;border:0;border-radius:0;padding:0;font-size:15px;font-weight:500;min-height:44px;text-align:left}
button:hover,a:hover{color:#006d53}
.person{font-size:17px;font-weight:600;letter-spacing:-.3px}
.person b,.person img,.row img{height:48px;width:48px;object-fit:cover;border-radius:50%;flex:none}
.person b{display:grid;place-items:center;background:#dceae4;color:#205445}
.person div,.row a div{overflow-wrap:anywhere;flex:1}
small{display:block;font-weight:400;color:#656d68;font-size:13px;letter-spacing:0;margin-top:4px}
em{font:600 12px "Helvetica Neue",Arial;background:#f5eddb;color:#815922;padding:6px 10px;border-radius:22px}
.watch{display:block;width:100%;background:#f1f3f1;margin:22px 0 15px;border-radius:18px;min-height:139px;position:relative;padding:19px 42% 19px 19px;overflow:hidden}
.watch img,.watch>svg{position:absolute;right:0;width:42%;height:100%;top:0;object-fit:contain;mix-blend-mode:multiply;color:#749082}
.watch>svg{padding:28px}
.watch span{letter-spacing:1.7px;color:#69736f;font-size:10px;font-weight:700;text-transform:uppercase}
.watch strong{display:block;font-size:21px;letter-spacing:-.8px;margin:8px 0 15px;overflow-wrap:anywhere}
.watch small,.sub a,.sub button{font-size:13px;color:#006d53;font-weight:500;gap:4px}
.sub{margin-bottom:4px;min-height:44px}
.switch{border-bottom:1px solid #e7e8e6;overflow:auto}
.switch button{font-size:14px;color:#686d6a;white-space:nowrap;border-bottom:2px solid transparent;justify-content:center}
.switch [aria-pressed=true]{color:#181c1b;font-weight:650;border-color:currentColor}
.row,.manage{min-height:77px;border-bottom:1px solid #e7e8e6;width:100%}
.row a{flex:1;font-weight:600;padding:10px 0}
.manage{min-height:56px}
.manage svg:last-child{margin-left:auto;color:#737d76}
</style>
