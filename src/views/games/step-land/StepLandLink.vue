<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useUserStore } from '@/store/user'
import { useLocaleStore } from '@/store/locale'
import { redirectToSsoLogin } from '@/utils/ssoRedirect'
import { claimStepWatch } from '@/api/stepLand'
const user=useUserStore(), locale=useLocaleStore(), router=useRouter(), route=useRoute()
const zh=computed(()=>locale.currentLocale.startsWith('zh'))
const text=(cn:string,en:string)=>zh.value?cn:en
const ticket=ref(sessionStorage.getItem('step-land:ticket')||'')
const busy=ref(false), error=ref('')
async function bind(){if(busy.value)return;busy.value=true;error.value='';try{await claimStepWatch(ticket.value);sessionStorage.removeItem('step-land:ticket');await router.replace(`${route.params.lang?'/'+route.params.lang:''}/games/step-land`)}catch{error.value=text('绑定失败，二维码可能已过期。请在手表刷新后重新扫描。','Could not link. Refresh the QR code on your watch and scan again.')}finally{busy.value=false}}
</script>
<template><main class="link"><span>STEP LAND / 步落</span><h1>{{text('让手表与世界相连。','Connect your watch to the world.')}}</h1><p>{{text('扫码后确认账号，绑定成功即进入起点 · 跑步公园。','Confirm your account to enter Starting Line · Running Park.')}}</p><section v-if="!ticket"><h2>{{text('请扫描手表上的二维码','Scan the QR code on your watch')}}</h2><p>{{text('打开 Step Land，二维码有效期为 5 分钟。','Open Step Land. The QR code is valid for 5 minutes.')}}</p></section><section v-else-if="!user.userInfo"><button @click="redirectToSsoLogin('store')">{{text('登录 Wristo 并继续','Sign in to Wristo')}}</button><p>{{text('登录后会回到这里，不需要重新扫码。','You will return here after signing in.')}}</p></section><section v-else><h2>{{user.userInfo.nickname}}</h2><p>{{text('手表将绑定到这个账号。每个账号限一块参赛手表。','This watch will be linked to this account. One competing watch per account.')}}</p><button :disabled="busy" @click="bind">{{busy?text('绑定中…','Linking…'):text('绑定这块手表','Link this watch')}}</button></section><p v-if="error" role="alert">{{error}}</p></main></template>
<style scoped>.link{max-width:650px;margin:70px auto;padding:30px;color:#244b3b}.link>span{letter-spacing:3px;font-size:12px}h1{font-size:36px}p{line-height:1.9;color:#66796b}section{padding:30px;border-radius:22px;background:#edf0e5;margin:30px 0}button{border:0;border-radius:12px;padding:16px 24px;background:#284e3b;color:white;cursor:pointer}button:disabled{opacity:.5}</style>
