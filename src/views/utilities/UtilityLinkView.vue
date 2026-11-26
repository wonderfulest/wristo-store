<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useUserStore } from '@/store/user'
import { useLocaleStore } from '@/store/locale'
import { redirectToSsoLogin } from '@/utils/ssoRedirect'
import { claimQrSetup } from '@/api/utilities'
import UtilitiesView from './UtilitiesView.vue'
const route=useRoute(),router=useRouter(),user=useUserStore(),locale=useLocaleStore()
const copy=(en:string,zh:string)=>locale.currentLocale.startsWith('zh')?zh:en
const token=computed(()=>typeof route.query.q==='string'?route.query.q:'')
const busy=ref(false),error=ref('')
async function bind(){
 if(busy.value)return
 if(!user.userInfo){redirectToSsoLogin('store');return}
 if(!/^[0-9a-f]{32}$/.test(token.value)){error.value=copy('Invalid link. Scan the code on your watch again.','链接无效，请重新扫描手表上的二维码。');return}
 busy.value=true;error.value=''
 try{await claimQrSetup(token.value);await router.replace(`${locale.currentLocale.startsWith('zh')?'/zh':''}/utilities/qr-pocket`)}
 catch{error.value=copy('Could not link. The code may have expired or the watch belongs to another account. Scan again or sign in with its owner account.','绑定未完成，二维码可能已过期或手表已绑定其他账号。请重新扫码，或登录原账号。')}
 finally{busy.value=false}
}
</script>
<template>
 <UtilitiesView v-if="!('q' in route.query)" />
 <main v-else class="link-page"><p class="brand">WRISTO / {{ copy('UTILITIES','小应用') }}</p><h1>{{ copy('Link QR Pocket','绑定 QR Pocket') }}</h1><p>{{ copy('Connect your watch, then upload a QR picture.','绑定这块手表后，直接上传二维码图片。') }}</p><div class="device"><span>◉</span><div><strong>QR Pocket</strong><p>{{ copy('Garmin watch · Ready to link','Garmin 手表 · 等待绑定') }}</p></div></div><p v-if="error" role="alert" class="error">{{ error }}</p><button class="primary" :disabled="busy" @click="bind">{{ busy?copy('Linking…','正在绑定…'):user.userInfo?copy('Link and continue','绑定并继续'):copy('Sign in and link','登录并绑定') }}</button><p class="hint">{{ copy('Your codes are shared across your linked QR Pocket watches.','已绑定的 QR Pocket 手表共用账号下的二维码。') }}</p></main>
</template>
<style scoped>
.link-page{max-width:440px;margin:48px auto;padding:30px 24px;color:#183c36}.brand{font-size:12px;letter-spacing:2px}h1{font-size:32px}p{line-height:1.8;color:#64766b}.device{display:flex;gap:20px;align-items:center;background:#f0f4eb;padding:24px;border-radius:20px;margin:28px 0}.device span{font-size:40px}.device p{margin:6px 0 0;font-size:14px}button{width:100%;min-height:52px;border:0;border-radius:12px;background:#214d42;color:white;font:inherit;cursor:pointer}button:disabled{opacity:.5}.hint{font-size:13px}.error{color:#a32828}
</style>
