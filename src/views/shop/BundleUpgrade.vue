<template>
  <main class="upgrade">
    <section aria-live="polite">
      <small>WRISTO · PREMIUM</small>
      <h1>{{ offer?.name || (zh ? '专属升级优惠' : 'Your upgrade offer') }}</h1>
      <p v-if="completed">{{ zh ? '支付已提交，确认后将自动开通权益。' : 'Payment submitted. Your membership will activate after confirmation.' }}</p>
      <template v-else-if="offer">
        <p>{{ offer.email }}</p>
        <div class="row">{{ zh ? '套餐原价' : 'Bundle price' }} <s>{{ usd(offer.price) }}</s></div>
        <div class="row">{{ zh ? '专属优惠' : 'Your savings' }} <b>−{{ usd(offer.discount) }}</b></div>
        <div class="row total">{{ zh ? '升级价' : 'Upgrade price' }} <strong>{{ usd(offer.total) }} USD</strong></div>
        <button :disabled="busy" @click="checkout">{{ busy ? '…' : (zh ? '立即升级' : 'Upgrade now') }}</button>
        <p>{{ zh ? '有效期至' : 'Valid until' }} {{ new Date(offer.expiry).toLocaleString() }}</p>
        <p>{{ zh ? '最终税费以结账页为准。' : 'Final taxes appear at checkout.' }}</p>
      </template>
      <p v-else-if="busy">{{ zh ? '正在核验优惠…' : 'Checking your offer…' }}</p>
      <p v-if="failed" role="alert">{{ zh ? '优惠暂不可用，请确认已登录收到邮件的账号，并从原邮件重新打开链接。' : 'Offer unavailable. Sign in with the account that received the email and reopen the original link.' }}</p>
    </section>
  </main>
</template>
<script setup lang="ts">
import { ref, onMounted } from 'vue'
import instance from '@/config/axios'
import { initializePaddle } from '@/utils/paddle'
import { requireCheckoutAdmission } from '@/api/purchase'
interface Offer { name:string; price:number; discount:number; total:number; expiry:string; lang:string; email:string; transactionId?:string }
const token=sessionStorage.getItem('upgrade:token')
const offer=ref<Offer>()
const busy=ref(true), failed=ref(false), completed=ref(false)
const zh=ref(document.documentElement.lang.startsWith('zh'))
const usd=(n:number)=>'$'+(n/100).toFixed(2)
onMounted(async()=>{
  try {
    if(!token) throw new Error()
    offer.value=await instance.post<unknown,Offer>('/purchase/upgrade',{token})
    zh.value=offer.value.lang==='zh'
  } catch { failed.value=true } finally { busy.value=false }
})
async function checkout(){
  if(busy.value) return
  busy.value=true
  failed.value=false
  try {
    await requireCheckoutAdmission()
    if(!window.Paddle) await new Promise<void>((resolve,reject)=>{
      const script=document.createElement('script')
      script.src='https://cdn.paddle.com/paddle/v2/paddle.js'
      script.onload=()=>resolve()
      script.onerror=reject
      document.head.appendChild(script)
    })
    const order=await instance.post<unknown,Offer>('/purchase/upgrade/checkout',{token})
    if(!order.transactionId || order.total!==offer.value?.total) throw new Error()
    initializePaddle(window.Paddle,event=>{
      if(event.name==='checkout.completed' && event.data?.transaction_id===order.transactionId){
        completed.value=true
        sessionStorage.removeItem('upgrade:token')
      }
      if(event.name==='checkout.error') failed.value=true
    })
    window.Paddle.Checkout.open({transactionId:order.transactionId,customer:{email:order.email},
      settings:{displayMode:'overlay',allowLogout:false,showAddDiscounts:false}})
  } catch { failed.value=true } finally { busy.value=false }
}
</script>
<style scoped>
.upgrade {padding:clamp(36px,8vw,110px) 16px;background:#f3f6fc;min-height:75vh;color:#132341}
section {max-width:480px;margin:auto;background:white;border-radius:24px;padding:clamp(20px,5vw,42px);box-shadow:0 16px 52px #102e6010}
small {color:#2757cb;font-weight:750;letter-spacing:2px}
h1 {margin:16px 0 8px;font-size:32px;line-height:1.15}
p {color:#566882;font-size:14px;overflow-wrap:anywhere}
.row {display:flex;justify-content:space-between;gap:12px;margin:20px 0}
.total {border-top:1px solid #dbe3ef;padding-top:22px;align-items:center}
strong {font-size:24px}
b {color:#147960}
button {width:100%;background:#174bd6;color:white;padding:16px;border:0;border-radius:14px;font-weight:700;font-size:17px;cursor:pointer}
button:disabled {opacity:.6}
</style>
