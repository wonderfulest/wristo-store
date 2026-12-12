<script setup lang="ts">
import { computed, ref } from 'vue'
import { useUserStore } from '@/store/user'
import { useLocaleStore } from '@/store/locale'
import { redirectToSsoLogin } from '@/utils/ssoRedirect'
import { scanGame } from '@/api/games'

const user = useUserStore()
const locale = useLocaleStore()
const zh = computed(() => locale.currentLocale.startsWith('zh'))
const ticket = ref(sessionStorage.getItem('game:ticket'))
const busy = ref(false)
const linked = ref('')
const failed = ref(false)
async function link() {
  if (!ticket.value || busy.value) return
  busy.value = true
  failed.value = false
  try {
    const game = await scanGame(ticket.value)
    linked.value = game.gameName + ' · ' + game.nickname
    sessionStorage.removeItem('game:ticket')
    ticket.value = null
  } catch { failed.value = true }
  finally { busy.value = false }
}
</script>
<template>
  <main class="game-scan">
    <h1>{{ zh ? '绑定手表游戏或工具' : 'Link a watch game or tool' }}</h1>
    <p v-if="linked" role="status">{{ zh ? '绑定成功' : 'Linked' }} · {{ linked }}</p>
    <p v-else-if="!ticket">{{ zh ? '请扫描手表游戏或工具中的二维码。' : 'Scan the QR code in your watch game or tool.' }}</p>
    <button v-else-if="!user.userInfo" @click="redirectToSsoLogin('store')">{{ zh ? '登录 Wristo' : 'Sign in to Wristo' }}</button>
    <template v-else>
      <p>{{ zh ? '仅绑定你自己手表上显示的二维码。' : 'Only link a QR code displayed on your own watch.' }}</p>
      <button :disabled="busy" @click="link">{{ zh ? '绑定到当前账号' : 'Link to this account' }} · {{ user.userInfo.nickname }}</button>
      <p v-if="failed" role="alert">{{ zh ? '无法绑定，请检查账号或重新扫码。' : 'Check your account or scan a fresh QR code.' }}</p>
    </template>
  </main>
</template>
<style scoped>
.game-scan { max-width: 560px; margin: 10vh auto; padding: 32px; color: #123f38; }
button { border: 0; border-radius: 12px; background: #125948; color: white; font: inherit; padding: 14px 22px; cursor: pointer; }
button:disabled { opacity: .55; }
</style>
