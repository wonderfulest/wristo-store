<template>
  <div class="auth-callback">
    <p v-if="loading" role="status">{{ t('auth.signingIn') }}</p>
    <template v-else-if="failed">
      <p role="alert">{{ t('auth.failed') }}</p>
      <button type="button" @click="redirectToSsoLogin('store')">{{ t('nav.signIn') }}</button>
    </template>
  </div>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { fetchSsoToken } from '@/api/sso'
import { getUserInfo } from '@/api/auth'
import { useUserStore } from '@/store/user'
import { getSsoRedirectUri, isSsoCallback, redirectToSsoLogin, takeSsoReturnPath } from '@/utils/ssoRedirect'
import { useI18n } from '@/i18n'

const loading = ref(true)
const failed = ref(false)
const { t } = useI18n()
const route = useRoute()
const router = useRouter()
const userStore = useUserStore()

const clientId = 'store'
const redirectUri = getSsoRedirectUri()

watch(() => route.query.code, async (code, _, onCleanup) => {
  if (!isSsoCallback(route.path)) return
  let disposed = false
  onCleanup(() => { disposed = true })
  const owner = userStore.token
  const isCurrent = () => !disposed && route.query.code === code && userStore.token === owner
  loading.value = true
  failed.value = false
  try {
    if (typeof code !== 'string' || !code.trim()) return
    const result = await fetchSsoToken({ code, clientId, redirectUri })
    if (!isCurrent() || typeof result?.accessToken !== 'string' || !result.accessToken.trim()) return
    // Keep the active account intact until both requests have succeeded.
    const profile = await getUserInfo(result.accessToken)
    if (!isCurrent() || !(Number(profile?.id) > 0)) return
    userStore.$patch(state => {
      state.token = result.accessToken
      state.userInfo = profile
    })
    // Only this successful return can reuse the staged profile.
    const meta = route.meta
    meta.storeProfileReady = true
    try {
      await router.replace(takeSsoReturnPath())
    } finally {
      delete meta.storeProfileReady
    }
  } catch {
    // The code may already have been consumed. Retry only on an explicit sign in.
  } finally {
    if (!disposed && isSsoCallback(route.path)) {
      failed.value = true
      loading.value = false
    }
  }
}, { immediate: true })
</script>

<style scoped>
.auth-callback {
  padding: 40px;
  text-align: center;
}
.auth-callback button {
  min-height: 44px;
  margin-top: 16px;
  padding: 0 24px;
  border: 0;
  border-radius: 8px;
  background: #0f6b68;
  color: #fff;
  font: inherit;
  cursor: pointer;
}
</style>
