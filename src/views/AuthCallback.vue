<template>
  <div class="auth-callback">
    <p v-if="loading">Signing you in, please wait...</p>
    <p v-else-if="error">Sign-in failed: {{ error }}</p>
  </div>
</template>

<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { fetchSsoToken } from '@/api/sso'
import type { SsoTokenResponseData } from '@/api/sso'
import { useUserStore } from '@/store/user'
import { getSsoRedirectUri, redirectToSsoLogin } from '@/utils/ssoRedirect'

const loading = ref(true)
const error = ref('')
const route = useRoute()
const router = useRouter()
const userStore = useUserStore()

const clientId = 'store'
const redirectUri = getSsoRedirectUri()

let disposed = false
onUnmounted(() => { disposed = true })
onMounted(async () => {
  let expectedToken = userStore.token
  const code = route.query.code as string
  if (!code) {
    error.value = 'Missing authorization code parameter'
    loading.value = false
    return
  }
  try {
    const res: SsoTokenResponseData = await fetchSsoToken({
      code,
      clientId,
      redirectUri
    })
    if (disposed || userStore.token !== expectedToken) return
    expectedToken = res.accessToken
    userStore.userInfo = null
    userStore.token = res.accessToken
    // Fetch and save user information
    await userStore.getUserInfo()
    if (disposed || userStore.token !== expectedToken) return
    const returnPath = sessionStorage.getItem('wristo:sso:return-path') || '/'
    sessionStorage.removeItem('wristo:sso:return-path')
    router.replace(returnPath)
  } catch (e: any) {
    if (disposed || userStore.token !== expectedToken) return
    error.value = e?.response?.data?.msg || e.message || 'Request failed'
    redirectToSsoLogin('store')
  } finally {
    loading.value = false
  }
})
</script>

<style scoped>
.auth-callback {
  padding: 40px;
  text-align: center;
}
</style> 
