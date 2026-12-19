<template>
  <div v-if="platform ? mobileUrl : downloads.hasLinks" class="app-card">
    <svg aria-hidden="true" width="28" height="40" viewBox="0 0 28 40" fill="none" stroke="#8eb7ff" stroke-width="2">
      <rect x="3" y="2" width="22" height="36" rx="5" />
      <path d="M10 33h8" />
      <circle cx="14" cy="18" r="6" fill="#8eb7ff" />
    </svg>
    <div>
      <b>{{ zh ? '在 Wristo App 中操作更简单' : 'Easier in the Wristo app' }}</b>
      <span>{{ zh ? '手机直接配色，无需从电脑传代码。' : 'Pick colors on your phone without transferring codes from your computer.' }}</span>
    </div>
    <a v-if="mobileUrl" class="get-app" :href="mobileUrl">{{ label }} ↗</a>
    <button v-else class="get-app" type="button" aria-haspopup="dialog" @click="picker?.showModal()">{{ label }} ↗</button>
    <dialog v-if="!platform" ref="picker" class="picker" aria-labelledby="qr-title" @click.self="picker?.close()">
      <div class="sheet">
        <button type="button" :aria-label="zh ? '关闭' : 'Close'" @click="picker?.close()">×</button>
        <h2 id="qr-title">{{ zh ? '下载 Wristo App' : 'Get the Wristo app' }}</h2>
        <p>{{ zh ? '用手机相机扫描对应的二维码' : 'Scan with your phone’s camera' }}</p>
        <div class="codes">
          <a v-for="store in stores" :key="store.name" :href="store.url" target="_blank" rel="noopener noreferrer">
            <QrcodeVue :value="store.url" :size="168" :margin="4" level="M" render-as="svg" />
            {{ store.name }} ↗
          </a>
        </div>
      </div>
    </dialog>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import QrcodeVue from 'qrcode.vue'
import { useCompanionAppsStore } from '@/store/companionApps'

const props = defineProps<{ zh: boolean }>()
const label = computed(() => props.zh ? '获取 App' : 'Get app')
const downloads = useCompanionAppsStore()
const picker = ref<HTMLDialogElement>()
const platform = ref<'android' | 'ios' | null>(null)
const mobileUrl = computed(() => platform.value ? downloads.apps[platform.value] : '')
const stores = computed(() => [
  { name: 'App Store', url: downloads.apps.ios },
  { name: 'Google Play', url: downloads.apps.android },
].filter(store => store.url))

onMounted(() => {
  const ua = navigator.userAgent
  if (/Android/i.test(ua)) platform.value = 'android'
  else if (/iPhone|iPad|iPod/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) platform.value = 'ios'
  void downloads.load()
})
</script>

<style scoped>
.app-card{display:flex;align-items:center;gap:12px;background:#253449;border:1px solid #ffffff21;border-radius:17px;padding:14px}
.app-card>svg{flex:none}
.app-card span{display:block;color:#c6ceda;font-size:13px;margin-top:4px}
.app-card .get-app{margin-left:auto;white-space:nowrap;background:white;color:#132846;padding:11px 14px;font:600 14px system-ui;border-radius:24px;text-decoration:none}
.picker{border:0;border-radius:20px;padding:0;margin:auto;color:#152236;background:white;max-width:94vw}
.picker::backdrop{background:#071323aa}
.sheet{text-align:center;padding:26px 20px;position:relative}
.sheet button{position:absolute;right:10px;top:8px;width:36px;height:36px;font-size:24px;color:#152236}
h2{font-size:21px;margin:0 22px}
p{color:#64758a;font-size:14px;margin:6px 0 14px}
.codes{display:flex;flex-wrap:wrap;gap:16px;justify-content:center}
.codes a{color:#245fee;display:grid;text-decoration:none;font-weight:600}
@media(max-width:850px){
  .app-card{padding:8px 12px;font-size:13px;gap:8px}
  .app-card span,.app-card>svg{display:none}
  .app-card .get-app{font-size:13px;padding:9px 12px}
}
</style>
