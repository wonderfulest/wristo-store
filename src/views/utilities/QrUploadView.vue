<script setup lang="ts">
import { useLocaleStore } from '@/store/locale'
import QrConfiguration from './QrConfiguration.vue'
const locale = useLocaleStore()
const copy = (en:string,zh:string) => locale.currentLocale.startsWith('zh') ? zh : en
</script>
<template>
 <main class="qr-page">
  <header><RouterLink :to="`${locale.currentLocale.startsWith('zh') ? '/zh' : ''}/utilities`">← {{ copy('Utilities','小应用') }}</RouterLink><span>WRISTO / QR POCKET</span></header>
  <h1>{{ copy('Upload your QR code','上传二维码') }}</h1>
  <p class="intro">{{ copy('Choose a picture. Keep it ready on your watch.','选择一张图片，随时在手表上展示。') }}</p>
  <QrConfiguration />
 </main>
</template>
<style scoped>
.qr-page{max-width:1160px;margin:auto;padding:42px 28px 96px;color:#183c36}header{display:flex;justify-content:space-between;align-items:center;gap:16px}header a{color:#496553;text-decoration:none}header span{font-size:12px;letter-spacing:2px;font-weight:700}h1{font-size:42px;letter-spacing:-1px;margin:42px 0 10px}.intro{color:#66776b;line-height:1.7;margin:0 0 30px}@media(max-width:600px){.qr-page{padding:24px 18px 70px}h1{font-size:32px;margin-top:30px}header span{font-size:10px;letter-spacing:1px}}
</style>
