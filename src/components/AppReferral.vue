<script setup lang="ts">
import { computed, onMounted, ref, onBeforeUnmount } from 'vue'
import { useRoute } from 'vue-router'
import QrcodeVue from 'qrcode.vue'
import { getCompanionApps } from '@/api/companionApps'
import { useLocaleStore, addLocaleToPath } from '@/store/locale'

const props = defineProps<{ entry?: 'unlock' | 'success', face?: unknown }>()
const route = useRoute()
const locale = useLocaleStore()
const zh = computed(() => locale.currentLocale === 'zh')
const source = props.entry || (['garmin','unlock','success'].includes(String(route.query.from)) ? String(route.query.from) : 'direct')
const raw = String(props.face ?? (props.entry ? route.query.appId : route.query.id) ?? '')
const id = /^\d{1,9}$/.test(raw) ? Number(raw) : 0
const path = '/app?from=' + source + '&id=' + id
const apps = ref({ios:'',android:''})
const loaded = ref(false)
const android = /Android/i.test(navigator.userAgent)
const mobile = android || /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
const platforms = ['ios','android'] as const
const ordered = android ? [...platforms].reverse() : platforms
const panel = ref<HTMLElement>()
let observer: IntersectionObserver | undefined
import { trackReferral } from '@/api/appReferral'
const track = (event: string) => trackReferral(source, id, event)
onMounted(async () => {
  if (props.entry) {
    observer = new IntersectionObserver(entries => {
      if (entries.some(e => e.isIntersecting)) {
        track('show')
        observer?.disconnect()
      }
    })
    observer.observe(panel.value!)
    return
  }
  track('visit')
  try { apps.value = await getCompanionApps() }
  catch { apps.value.ios = 'https://apps.apple.com/app/id6811300302' }
  finally { loaded.value = true }
})
onBeforeUnmount(()=>observer?.disconnect())
</script>
<template>
  <section ref="panel" class="referral" :class="{landing: !entry}">
    <strong>WRISTO</strong>
    <h1 v-if="!entry">{{ zh ? '下载 Wristo' : 'Get Wristo' }}</h1>
    <p>{{ zh ? '每天发现新的 Garmin 表盘，找到适合你手表的设计。' : 'Explore new Garmin watch faces every day and find designs for your watch.' }}</p>
    <router-link v-if="entry" :to="addLocaleToPath(path, locale.currentLocale)">{{ zh ? '下载 Wristo' : 'Get Wristo' }} →</router-link>
    <template v-else-if="loaded">
      <div v-if="apps.ios || apps.android" class="links">
        <template v-for="key in ordered" :key="key">
          <a v-if="apps[key]" :href="apps[key]" @click="track(key)">{{ key==='ios' ? 'App Store' : 'Google Play' }} ↗</a>
        </template>
      </div>
      <p v-if="mobile ? !apps[ordered[0]] : !apps.ios && !apps.android">{{ zh ? '当前设备的下载链接暂不可用。' : 'Download temporarily unavailable for this device.' }}</p>
      <template v-if="!mobile && (apps.ios || apps.android)">
        <qrcode-vue :value="'https://wristo.io'+path" :size="148" :margin="4" />
        <p>{{ zh ? '使用手机扫码下载' : 'Scan with your phone to download' }}</p>
      </template>
    </template>
    <p v-else>…</p>
  </section>
</template>
<style scoped>
.referral{box-sizing:border-box;margin:20px auto 0;padding:20px;border-radius:20px;text-align:center;background:#eff6f4;color:#143932;max-width:620px}
.landing{margin:8vh auto;padding:clamp(24px,6vw,64px) 20px}
strong{font-size:13px;letter-spacing:.18em}
h1{font-size:clamp(34px,5vw,56px);margin:20px 0 0}
p{font-size:15px;line-height:1.55;margin:12px auto;max-width:380px}
.links{display:flex;justify-content:center;gap:10px;flex-wrap:wrap;margin:24px auto}
a{display:inline-block;padding:12px 20px;border-radius:28px;background:#12483d;color:white;text-decoration:none;font-weight:600}
a:hover{background:#216659}
.links a+a{background:white;color:#12483d}
</style>
