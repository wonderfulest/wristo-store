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
  <section v-if="entry" ref="panel" class="referral">
    <strong>WRISTO</strong>
    <p>{{ zh ? '每天发现新的 Garmin 表盘，找到适合你手表的设计。' : 'Explore new Garmin watch faces every day and find designs for your watch.' }}</p>
    <router-link :to="addLocaleToPath(path, locale.currentLocale)">{{ zh ? '下载 Wristo' : 'Get Wristo' }} →</router-link>
  </section>
  <section v-else class="landing">
    <div class="hero">
      <div class="copy">
        <div class="eyebrow">{{ zh ? '下载 WRISTO APP' : 'THE WRISTO APP' }}</div>
        <h1>{{ zh ? '你的 Garmin，' : 'Your Garmin.' }}<span>{{ zh ? '你的风格。' : 'Your style.' }}</span></h1>
        <p>{{ zh ? '每天发现新的 Garmin 表盘，找到适合你手表的设计。' : 'Discover new watch faces every day and find designs that fit your Garmin.' }}</p>
        <div class="actions" :aria-busy="!loaded">
          <template v-if="loaded">
            <div v-if="apps.ios || apps.android" class="links">
              <template v-for="key in ordered" :key="key">
                <a v-if="apps[key]" :href="apps[key]" @click="track(key)">
                  <img :src="key === 'ios' ? '/images/app-downloads/apple.svg' : '/images/app-downloads/google-play.svg'" alt="" width="28" height="30">
                  <span>
                    <small>{{ zh ? '前往下载' : key === 'ios' ? 'Download on the' : 'GET IT ON' }}</small>
                    {{ key === 'ios' ? 'App Store' : 'Google Play' }}
                  </span>
                </a>
              </template>
            </div>
            <div v-if="mobile ? !apps[ordered[0]] : !apps.ios && !apps.android" role="status">{{ zh ? '当前设备的下载链接暂不可用。' : 'Download temporarily unavailable for this device.' }}</div>
            <div v-if="!mobile && (apps.ios || apps.android)" class="scan">
              <qrcode-vue :value="'https://wristo.io'+path" :size="108" :margin="4" />
              <div><b>{{ zh ? '扫码下载' : 'Scan to download' }}</b>{{ zh ? '使用手机相机扫描二维码' : 'Use your phone’s camera' }}</div>
            </div>
          </template>
        </div>
      </div>
      <div class="art">
        <img class="phone" src="/images/app-downloads/ios-home.webp" fetchpriority="high" :alt="zh ? 'Wristo iOS 首页的 Garmin 表盘推荐' : 'Garmin watch faces on the Wristo iOS home screen'">
        <img class="face classic" src="/images/app-downloads/253581.webp" alt="">
        <img class="face digital" src="/images/app-downloads/253661.webp" alt="">
        <img class="face pastel" src="/images/app-downloads/249222.webp" alt="">
      </div>
    </div>
  </section>
</template>

<style scoped>
.referral{box-sizing:border-box;margin:20px auto 0;padding:20px;border-radius:20px;text-align:center;background:#eff6f4;color:#143932;max-width:620px}
.referral strong{font-size:13px;letter-spacing:.18em}
.referral p{font-size:15px;line-height:1.55;margin:12px auto;max-width:380px}
.referral a{display:inline-block;padding:12px 20px;border-radius:28px;background:#12483d;color:white;text-decoration:none;font-weight:600}
.referral a:hover{background:#216659}

.landing {
  display: grid;
  align-items: center;
  overflow: hidden;
  background: linear-gradient(110deg,#f5faf7 18%,#d0f2e7);
  color: #102e2b;
  font: 15px 'Helvetica Neue',Arial,sans-serif;
}
.hero {
  display: flex;
  align-items: center;
  width: min(88%,1220px);
  margin: auto;
  padding: 28px 0;
}
.copy { width:49%; position:relative; z-index:1 }
.eyebrow { font-size:12px; letter-spacing:2px; color:#00796a; font-weight:700 }
.eyebrow::before { content:''; display:inline-block; width:28px; height:2px; background:currentColor; vertical-align:middle; margin-right:12px }
h1 { font:bold clamp(54px,6.25vw,92px)/1 Arial,sans-serif; letter-spacing:-.077em; margin:24px 0; color:inherit }
h1 span { display:block; color:#008576 }
h1:lang(zh) { line-height:1.2; font-size:min(5.6vw,80px); letter-spacing:-.04em }
.copy p { font-size:20px; line-height:1.5; color:#48635e; max-width:min(92%,416px); margin:0 0 34px }
.actions { min-height:59px }
.links { display:flex; gap:12px }
.links a {
  display:flex;
  align-items:center;
  justify-content:center;
  gap:10px;
  width:180px;
  height:59px;
  border-radius:13px;
  color:white;
  background:#101817;
  text-decoration:none;
  text-align:left;
  font-size:21px;
  font-weight:500;
  line-height:1;
  letter-spacing:-.6px;
}
.links a:hover { background:#12483d }
.links a:focus-visible { outline:3px solid #008576; outline-offset:4px }
.links small { display:block; font-size:11px; letter-spacing:.1px; margin-bottom:3px }
.scan { display:flex; align-items:center; gap:17px; margin-top:32px; line-height:1.6; font-size:14px; color:#57706b }
.scan b { display:block; font-size:15px; color:#102e2b }
.scan :deep(canvas) { border-radius:12px; box-shadow:0 3px 16px #15413712 }
.art { width:51%; aspect-ratio:622/680; position:relative; display:grid; place-items:center; container-type:inline-size }
.art::before {
  content:'';
  position:absolute;
  width:87%;
  aspect-ratio:1;
  border-radius:50%;
  background:linear-gradient(140deg,#94e5cd,#38ae97);
  box-shadow:0 0 0 7cqw #ffffff28,0 0 0 calc(7cqw + 1px) #fff9,0 0 0 15cqw #ffffff18,0 0 0 calc(15cqw + 1px) #fff7;
}
.phone {
  position:relative;
  width:46%;
  box-sizing:border-box;
  border:1.4cqw solid #101313;
  border-radius:7.6cqw;
  box-shadow:0 0 0 .32cqw #a8aca8,0 0 0 .64cqw #353c39,2cqw 5cqw 7cqw #00483a55;
  transform:rotate(7deg);
}
.face { position:absolute; border-radius:50%; box-shadow:0 3cqw 4cqw #003b3650,0 0 0 .64cqw #ffffffa8 }
.classic { width:25.5%; left:1%; top:18%; transform:rotate(-12deg) }
.digital { width:29%; right:0; bottom:16%; transform:rotate(12deg) }
.pastel { width:17%; left:4%; bottom:14%; transform:rotate(-7deg) }
@media(max-width:850px) {
  .hero { display:block; width:100%; text-align:center; padding:42px 0 24px }
  .copy { width:94%; margin:auto }
  h1 { font-size:min(13vw,68px); margin:16px 0 }
  h1:lang(zh) { font-size:min(11vw,60px) }
  .copy p { font-size:16px; margin:0 auto 24px; max-width:340px }
  .scan { display:none }
  .links { justify-content:center; gap:8px }
  .links a { font-size:18px; height:52px; width:158px; gap:6px }
  .links small { font-size:10px }
  .links img { width:24px }
  .art { width:min(90%,460px); margin:18px auto 0 }
}
</style>
