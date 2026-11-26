<script setup lang="ts">
defineProps<{ zh: boolean }>()
</script>

<template>
  <section class="park-guide" aria-label="Step Land introduction">
    <img class="banner" src="/games/step-land/banner.png" alt="Step Land — Walk. Grow. Build together." width="1440" height="720">
    <div class="guide-copy">
      <div class="guide-title"><img src="/games/step-land/logo.png" alt="" width="56" height="56"><h2>{{ zh ? '走路，让公园多一点变化。' : 'A little walk. A growing park.' }}</h2></div>
      <p>{{ zh ? '手表同步步数，网页报名与建设。与其他居民一起，为共同的公园添一座亭、种一片花。' : 'Sync steps on your watch. Enter contests and build on the web. Add a pavilion or flowers to a park shared with your neighbors.' }}</p>
      <ol><li>{{ zh ? '扫描手表二维码，登录并确认绑定。' : 'Scan the watch QR code, sign in and confirm linking.' }}</li><li>{{ zh ? '今天报名明天的地块，带着手表走路并同步。' : 'Book tomorrow’s plot, walk with your watch and sync.' }}</li><li>{{ zh ? '争取建设机会，在网页留下你的贡献。' : 'Earn building opportunities and contribute on the website.' }}</li></ol>
      <a class="store-link" href="https://apps.garmin.com/apps/37f9824c-d468-49df-90ac-f4000180a8b7" target="_blank" rel="noopener noreferrer">{{ zh ? '前往 Garmin 商店' : 'View on Garmin Connect IQ' }} ↗</a>
      <details><summary>{{ zh ? '查看完整玩法与设备要求' : 'Game rules and requirements' }}</summary>
        <p>{{ zh ? '昨日地块冠军且至少计入 3,000 步，可在结算后建设一次主体。当天已报名且达到 4,500 个有效步数，可装饰当天地块一次。' : 'Yesterday’s plot winner with at least 3,000 credited steps may build one main structure after settlement. Today’s entrants reaching 4,500 credited steps may place one decoration on their plot.' }}</p>
        <p>{{ zh ? '比赛使用 UTC 日期，次日 02:00 UTC（北京时间 10:00）结算，建设机会在当日 UTC 结束时到期。每一天都需要单独报名。首次采样之前的步数不追溯计入。' : 'Contest days follow UTC and settle at 02:00 UTC the next day. Building rights expire at the end of that UTC day. Enter separately each day. Steps before the first sample are not credited.' }}</p>
        <p>{{ zh ? '每增加 10 位居民解锁一块新地，当前地图共 9 块。支持 Venu 3、Forerunner 965 和 fēnix 7。需要 Wristo 账号、配对手机上的 Garmin Connect 和联网；手表界面为英文，网站支持中英文。' : 'Each 10 new residents unlock another plot, up to nine on the current map. Supports Venu 3, Forerunner 965 and fēnix 7. Requires a Wristo account, Garmin Connect on a paired phone and internet access. The watch interface is English; the website supports English and Chinese.' }}</p>
      </details>
      <small>{{ zh ? '上方为主题插画；实际游戏使用下方二维社区地图。' : 'Promotional artwork above; play uses the 2D community map below.' }}</small>
    </div>
  </section>
  <section class="watch-preview" :aria-label="zh ? '手表界面预览' : 'Watch interface preview'">
    <figure v-for="screen in [{ file: 'watch-steps', cn: '同步步数与排名', en: 'Steps and rank' }, { file: 'watch-result', cn: '查看昨日结果', en: 'Yesterday’s result' }, { file: 'watch-qr', cn: '扫码进入社区', en: 'Open your community' }]" :key="screen.file">
      <img :src="`/games/step-land/${screen.file}.png`" :alt="zh ? screen.cn : screen.en" width="454" height="454" loading="lazy">
      <figcaption>{{ zh ? screen.cn : screen.en }}</figcaption>
    </figure>
    <p>{{ zh ? '模拟器界面 · 步数、排名与建设结果为示例数据。' : 'Simulator screens · Steps, rank and building results are sample data.' }}</p>
  </section>
</template>

<style scoped>
.store-link{display:inline-block;background:#28583b;color:#fff;padding:12px 18px;border-radius:9px;text-decoration:none;font-size:13px}.store-link:focus-visible{outline:3px solid #b88632;outline-offset:3px}
.park-guide{background:#f3f3e8;border:1px solid #dde3d4;border-radius:20px;overflow:hidden;margin:24px 0 32px;display:grid;grid-template-columns:1fr 1fr;align-items:center}.banner{display:block;width:100%;height:auto}.guide-copy{padding:24px}.guide-title{display:flex;gap:14px;align-items:center}.guide-title img{border-radius:14px}.guide-title h2{font-size:22px;line-height:1.4;margin:0;color:#234b35}.guide-copy p,.guide-copy li{font-size:13px;line-height:1.8;color:#536b52}.guide-copy ol{padding-left:20px}.guide-copy details{border-top:1px solid #d8dfcc;padding-top:14px;margin:18px 0 12px}.guide-copy summary{cursor:pointer;font-size:13px;color:#28583b}.guide-copy summary:focus-visible{outline:2px solid #28583b;outline-offset:4px}.guide-copy small{font-size:10px;color:#74856c;line-height:1.6;display:block}@media(max-width:800px){.park-guide{grid-template-columns:1fr}.guide-copy{padding:22px}.guide-title h2{font-size:21px}}
</style>
<style scoped>
.watch-preview{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:20px;max-width:660px;margin:0 auto 32px}.watch-preview figure{margin:0;text-align:center}.watch-preview img{display:block;width:100%;height:auto;border-radius:50%;border:5px solid #244534}.watch-preview figcaption{font-size:12px;color:#466449;margin-top:10px}.watch-preview p{grid-column:1/-1;text-align:center;font-size:11px;color:#74856c;margin:0}@media(max-width:600px){.watch-preview{gap:12px}.watch-preview img{border-width:3px}.watch-preview figcaption{font-size:11px}}
</style>
