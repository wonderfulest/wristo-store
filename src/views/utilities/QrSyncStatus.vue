<script setup lang="ts">
import { onBeforeUnmount, ref, watch } from 'vue'
import { useLocaleStore } from '@/store/locale'
import { getQrReceipts, type QrReceipt } from '@/api/utilities'
const props=defineProps<{revision:number}>(), locale=useLocaleStore()
const copy=(en:string,zh:string)=>locale.currentLocale.startsWith('zh')?zh:en
const rows=ref<QrReceipt[]>([]),error=ref(false),loading=ref(true),waiting=ref(true)
let timer:ReturnType<typeof setTimeout>|undefined, generation=0, deadline=0
async function refresh(g:number){
 try{const result=await getQrReceipts();if(g!==generation)return;rows.value=result;error.value=false}
 catch{if(g!==generation)return;error.value=true}
 if(g!==generation)return
 loading.value=false
 waiting.value=rows.value.some(r=>r.revision<props.revision)
 if(Date.now()<deadline&&(error.value||waiting.value||!rows.value.length))timer=setTimeout(()=>void refresh(g),5000)
}
function restart(){clearTimeout(timer);deadline=Date.now()+120000;void refresh(++generation)}
watch(()=>props.revision,restart,{immediate:true})
onBeforeUnmount(()=>{generation++;clearTimeout(timer)})
</script>
<template><aside class="sync-panel"><h2>{{ copy('Your watch','我的手表') }}</h2><p v-if="loading" role="status">{{ copy('Checking connection…','正在检查连接…') }}</p><p v-else-if="error" role="status">{{ copy('Could not check sync status. Your saved codes are safe.','暂时无法确认同步状态，已保存内容不会丢失。') }}</p><p v-else-if="!rows.length">{{ copy('Link a watch to sync your saved codes.','连接手表后，即可同步已保存的二维码。') }}</p><div v-for="(row,index) in rows" :key="row.installationId" class="watch"><strong>◉ Garmin · {{ index+1 }}</strong><p role="status" :class="{received:row.revision>=revision}">{{ row.revision>=revision?copy('✓ Synced to watch','✓ 已同步到手表'):copy('Saved · Waiting for watch','已保存 · 等待手表连接') }}</p></div><p v-if="waiting&&rows.length" class="hint">{{ copy('Keep QR Pocket open in Manage on phone. Older clients: choose Sync now on your watch.','请保持手表 QR Pocket 的「手机管理」页面打开。旧版应用请在手表选择「立即同步」。') }}</p><button v-if="error||waiting" @click="restart">{{ copy('Check again','重新检查同步') }}</button><hr><h3>{{ copy('Connect a watch','连接手表') }}</h3><ol><li>{{ copy('Download and open QR Pocket on your watch.','下载并打开手表上的 QR Pocket。') }}</li><li>{{ copy('Scan the setup code with your phone.','按手表提示，用手机扫码。') }}</li><li>{{ copy('Sign in to this account and link.','登录同一账号，完成绑定。') }}</li></ol><RouterLink :to="`${locale.currentLocale.startsWith('zh')?'/zh':''}/utilities/link`">{{ copy('Can’t scan? Enter a binding code →','无法扫码？输入绑定码 →') }}</RouterLink></aside></template>
<style scoped>
.sync-panel{background:#f0f4eb;border:1px solid #e2e8db;border-radius:22px;padding:26px;height:fit-content}h2{font-size:20px;margin:0 0 22px}h3{font-size:16px}p,li{font-size:14px;line-height:1.8;color:#657569}.watch{padding:14px 0;border-bottom:1px solid #dde5d7}.watch p{margin:7px 0 0}.received{color:#28734c}hr{border:0;border-top:1px solid #d8e1d1;margin:24px 0}ol{padding-left:20px}li{margin-bottom:10px}a{font-size:13px;color:#315d47}button{min-height:44px;background:white;border:1px solid #bdcbbb;border-radius:9px;padding:8px 14px;color:#214d42;cursor:pointer}.hint{font-size:13px}
</style>
