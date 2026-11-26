<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { useLocaleStore } from '@/store/locale'
const route = useRoute()
const locale = useLocaleStore()
const zh = computed(() => locale.currentLocale.startsWith('zh'))
const target = computed(() => `${route.params.lang ? '/' + route.params.lang : ''}/games/step-land`)
</script>

<template>
  <section class="park-feature" aria-labelledby="park-feature-title">
    <router-link :to="target" class="park-art" tabindex="-1" aria-hidden="true">
      <img src="/games/step-land/banner.png" alt="" width="1440" height="720">
      <span>{{ zh ? '主题插画 · 游戏采用二维地图' : 'Key art · Gameplay uses a 2D map' }}</span>
    </router-link>
    <div class="park-copy">
      <span class="park-label">WRISTO / COMMUNITY GAME</span>
      <h2 id="park-feature-title">{{ zh ? '步落' : 'Step Land' }}</h2>
      <p class="park-tagline">{{ zh ? '每一步，都让这里生长。' : 'A park built with every step.' }}</p>
      <p>{{ zh ? '连接 Garmin 手表，报名明天的地块。用每天的步数争取建设机会，一起为公园添一座亭、种一片花。' : 'Connect your Garmin watch and enter tomorrow’s plot contest. Walk to earn a chance to add a pavilion, plant flowers and grow a shared park.' }}</p>
      <ul><li>{{ zh ? '手表同步步数' : 'Sync steps on your watch' }}</li><li>{{ zh ? '网页报名与建设' : 'Enter and build on the web' }}</li><li>{{ zh ? '社区共同成长' : 'Grow together' }}</li></ul>
      <router-link :to="target" class="park-link">{{ zh ? '探索步落与玩法' : 'Explore Step Land' }} <span aria-hidden="true">↗</span></router-link>
      <small>{{ zh ? '需要 Wristo 账号、配对手机与网络连接。' : 'Requires a Wristo account, a paired phone and internet access.' }}</small>
    </div>
  </section>
</template>

<style scoped>
.park-feature{display:grid;grid-template-columns:1.15fr 1fr;border-radius:24px;overflow:hidden;background:#163d2c;color:#f8f3df;margin:0 0 48px}.park-art{position:relative;align-self:center;display:block}.park-art img{display:block;width:100%;height:auto}.park-art>span{position:absolute;bottom:10px;left:12px;font-size:10px;color:#fff8dc;background:#123522cc;padding:5px 8px;border-radius:5px}.park-copy{padding:36px}.park-label{font-size:10px;letter-spacing:2px;color:#d4c697}.park-copy h2{font-size:38px;margin:12px 0 4px;letter-spacing:-1px}.park-tagline{font-size:20px!important;color:#f0d995!important;margin:0 0 16px}.park-copy p{font-size:14px;line-height:1.8;color:#cfddca}.park-copy ul{display:flex;flex-wrap:wrap;gap:8px 18px;padding:0;list-style:none;color:#d9e3d1;font-size:12px;margin:22px 0}.park-link{display:flex;align-items:center;justify-content:space-between;gap:24px;background:#f0d995;color:#183d2b;padding:14px 18px;border-radius:9px;text-decoration:none;font-weight:650}.park-link:focus-visible{outline:3px solid white;outline-offset:4px}.park-copy small{display:block;font-size:11px;color:#b7c8b3;margin-top:14px;line-height:1.6}@media(max-width:800px){.park-feature{grid-template-columns:1fr}.park-copy{padding:25px}.park-copy h2{font-size:32px}}
</style>
