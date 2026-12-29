<template>
  <div class="code-input-page">
    <div class="content-container">
      <div class="product" aria-hidden="true">
        <div class="watch">
          <img src="/images/activation-venu3.png" alt="" width="636" height="882" />
          <div class="screen">
            <small>{{ t('code.example') }}</small>
            <b>482 716</b>
            <em>wristo.io/code</em>
          </div>
        </div>
      </div>
      <section class="panel">
        <div class="code-logo"><img src="/logo.svg" alt="" width="26" height="26" />wristo</div>
        <h1>{{ t('code.title') }}</h1>
        <p class="desc" id="watch-code-help">{{ t('code.desc') }}</p>

        <form class="code-form" @submit.prevent="handleContinue">
          <div class="digits" :class="{ 'invalid-code': invalidCode }">
            <div class="slots" aria-hidden="true">
              <span
              v-for="n in 6"
              :key="n"
              :class="{ active: n === cursor + 1, selected: n > cursor && n <= selectionEnd }"
            >{{ code[n - 1] }}</span>
            </div>
            <input
              id="watch-code"
              ref="codeInput"
              v-model="code"
              :aria-label="t('code.label')"
              :readonly="loading"
              :aria-invalid="invalidCode"
              @paste="pasteCode"
              type="text"
              inputmode="numeric"
              pattern="[0-9]*"
              maxlength="6"
              required
              autocomplete="one-time-code"
              aria-describedby="watch-code-help"
              @input="handleInput"
              @selectionchange="syncCursor"
              @focus="syncCursor"
              @click="syncCursor"
              @keyup="syncCursor"
            />
          </div>

          <p v-if="invalidCode" class="watch-code-error" role="alert">{{ error }}</p>
          <template v-if="needsEmail">
            <label>{{ t('code.freeEmail') }}
              <input v-model.trim="email" type="email" class="coupon-input" autocomplete="email"
                placeholder="name@example.com" required maxlength="254" :readonly="loading"
                @input="sent = false; emailCode = ''; error = ''" />
            </label>
            <template v-if="sent">
              <label aria-live="polite">{{ t('code.freeSent', { email }) }}
                <input v-model="emailCode" class="coupon-input" inputmode="numeric" autocomplete="one-time-code"
                  maxlength="6" pattern="[0-9]{6}" required :readonly="loading" />
              </label>
              <button type="button" class="btn outline" :disabled="loading" @click="sendVerification">{{ t('receipt.resend') }}</button>
            </template>
          </template>

          <div
            v-if="showCouponInput"
            class="input-group"
          >
            <label class="input-label">{{ t('code.couponLabel') }}</label>
            <input
              v-model="coupon"
              type="text"
              :placeholder="t('code.couponPlaceholder')"
              class="code-input coupon-input"
              @input="handleInput"
            />
            <div class="input-desc">
              {{ t('code.couponHelp') }}
            </div>
          </div>

          <div v-if="error && !invalidCode" class="message error-message" role="alert">
            <el-icon class="message-icon" aria-hidden="true"><WarningFilled /></el-icon>
            <div class="message-text">{{ error }}
              <RouterLink v-if="showManageActivations" :to="localizedPath('/user/activation-records')" class="manage-activations">{{ t('activations.manage') }} →</RouterLink>
            </div>
          </div>

          <div v-if="success" class="message success-message" role="status">
            <el-icon class="message-icon" aria-hidden="true"><CircleCheckFilled /></el-icon>
            <div class="message-text">{{ success }}</div>
          </div>

          <button type="submit" class="btn primary" :disabled="loading" :aria-busy="loading">
            {{ loading ? t('code.checking') : needsEmail ? t(sent ? 'code.freeUnlock' : 'code.freeSend') : t('code.continue') }}
            <el-icon aria-hidden="true"><Loading v-if="loading" class="is-loading" /><Right v-else /></el-icon>
          </button>
          <button v-if="!needsEmail" type="button" class="btn outline" :disabled="loading" @click="handleAlreadyPurchased">
            <el-icon aria-hidden="true"><ShoppingBag /></el-icon>
            {{ t('code.alreadyPurchased') }}
          </button>
          <button type="button" class="btn help-link-inline" @click="handleLearnMore">
            <el-icon aria-hidden="true"><QuestionFilled /></el-icon>
            {{ t('code.helpQuestion') }}
          </button>
        </form>
        <div v-if="!isLoggedIn" class="premium">
          {{ t('code.member') }}
          <button type="button" class="btn sign-in" :disabled="loading" @click="signIn">
            <el-icon aria-hidden="true"><User /></el-icon>
            {{ t('nav.signIn') }}
          </button>
        </div>
      </section>
    </div>
    <AppDownloadDialog code-entry v-if="!route.query._ptxn" @dismiss="codeInput?.focus()" />
    <SmartwatchCodeHelpModal v-model="showCodeHelpModal" />
  </div>
</template>

<script setup lang="ts">
import { ElIcon } from 'element-plus'
import 'element-plus/es/components/icon/style/css'
import { isInvalidWatchCode, parseWatchCode, pasteWatchCode } from '@/utils/watchCode'
import { ref, computed, nextTick, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { sendFreeCode, purchaseByCode, checkPurchaseByToken, continuePurchase } from '@/api/pay'
import { activationFeedback } from '@/utils/activationFeedback'
import { useShopOptionsStore } from '@/store/shopOptions'
import { useUserStore } from '@/store/user'
import { addLocaleToPath, useLocaleStore } from '@/store/locale'
import { useI18n } from '@/i18n'
import SmartwatchCodeHelpModal from '@/components/SmartwatchCodeHelpModal.vue'
import AppDownloadDialog from '@/components/AppDownloadDialog.vue'
import type { PurchaseData } from '@/types/purchase'
import type { CheckPurchaseResponse } from '@/types/purchase-check'
import { buildSsoLoginUrl } from '@/utils/ssoRedirect'
import { Right, CircleCheckFilled, Loading, QuestionFilled, ShoppingBag, User, WarningFilled } from '@element-plus/icons-vue'

const codeInput = ref<HTMLInputElement>()
const code = ref('')
const needsEmail = ref(false)
const email = ref('')
const emailCode = ref('')
const sent = ref(false)
const coupon = ref('')
const invalidCode = ref(false)
const error = ref('')
const showManageActivations = ref(false)
const success = ref('')
const loading = ref(false)
const showCouponInput = ref(false)
const showCodeHelpModal = ref(false)
const router = useRouter()
const route = useRoute()
const store = useShopOptionsStore()
const userStore = useUserStore()
const localeStore = useLocaleStore()
const { t } = useI18n()

const localizedPath = (path: string) => addLocaleToPath(path, localeStore.currentLocale)

// 检查用户是否已登录
const isLoggedIn = computed(() => !!userStore.userInfo)

// 处理自动解锁逻辑
const handleAutoUnlock = (purchaseResult: CheckPurchaseResponse) => {
  if (purchaseResult.subscription) {
    // 通过订阅计划激活
    const subscriptionName = purchaseResult.subscription.name || t('code.subscriptionPlan')
    success.value = t('code.successSubscription').replace('{name}', subscriptionName)
  } else if (purchaseResult.purchase) {
    // 通过产品购买激活
    success.value = t('code.successPurchase')
  } else {
    // 默认激活成功消息
    success.value = t('code.successDefault')
  }
}

function rejectInvalidCode(reason: unknown) {
  if (!isInvalidWatchCode(reason)) return false
  clearMessages()
  code.value = ''
  invalidCode.value = true
  error.value = t('activation.errorInvalidCode')
  void nextTick(() => {
    codeInput.value?.focus()
    syncCursor()
    navigator.vibrate?.(35)
  })
  return true
}

async function sendVerification() {
  loading.value = true
  error.value = ''
  try {
    const result = await sendFreeCode(email.value, code.value)
    sent.value = result.delivered
    emailCode.value = ''
    if (!result.delivered) error.value = t('receipt.failed', { email: email.value })
  } catch (reason) {
    if (!rejectInvalidCode(reason)) error.value = t('receipt.retry')
  } finally {
    loading.value = false
  }
}

function trackWatchStep(step: string, appId?: number) {
  try {
    if (!(window as any).wristoPrivateSetup) {
      ;(window as any).gtag?.('event', 'watch_activation_step', {
        step, ...(appId ? { app_id: String(appId) } : {})
      })
    }
  } catch { /* Analytics must never block activation. */ }
}

const handleContinue = async () => {
  if (loading.value) return
  if (code.value.length !== 6) {
    codeInput.value?.focus()
    trackWatchStep('invalid_length')
    error.value = t('code.errorLength')
    return
  }
  error.value = ''
  showManageActivations.value = false
  success.value = ''
  loading.value = true
  
  try {
    if (needsEmail.value) {
      if (!sent.value) return await sendVerification()
      const result = await purchaseByCode(code.value, { email: email.value, emailCode: emailCode.value })
      if (result.activated) {
        clearMessages()
        success.value = t('code.successDefault')
      } else {
        error.value = t('code.freeInvalid')
      }
      return
    }
    // 如果用户已登录，先检查购买状态
    if (isLoggedIn.value) {
      try {
        const purchaseResult: CheckPurchaseResponse = await checkPurchaseByToken(code.value)
        if (purchaseResult && purchaseResult.isPurchase) {
          // 已购买，自动解锁
          handleAutoUnlock(purchaseResult)
          return
        }
        const feedback = activationFeedback(purchaseResult)
        if (feedback.manage) {
          error.value = t(feedback.key!)
          showManageActivations.value = true
          return
        }
      } catch (purchaseCheckError) {
        if (rejectInvalidCode(purchaseCheckError)) return
        const feedback = activationFeedback(purchaseCheckError as { code?: number; msg?: string })
        if (feedback.manage) {
          error.value = t(feedback.key!)
          showManageActivations.value = true
          return
        }
        // 购买检查失败，继续正常流程
        console.log('Purchase check failed, continuing with normal flow:', purchaseCheckError)
      }
    }
    
    // 正常流程：获取产品信息并跳转到购买页面
    trackWatchStep('lookup')
    const purchaseData: PurchaseData = await purchaseByCode(code.value)
    if (purchaseData.emailVerificationRequired) {
      needsEmail.value = true
      return
    }
    if (purchaseData.activated) {
      success.value = t('code.successDefault')
      return
    }
    trackWatchStep('options', purchaseData.request?.appid)
    store.setData(purchaseData)
    if (coupon.value.trim()) {
      // 将口令码保存到全局 discountCode，后续 PurchaseOptions / Checkout 统一使用
      store.setDiscountCode(coupon.value.trim())
      router.push({
        path: localizedPath('/purchase-options'),
        query: { source: 'code', discountCode: coupon.value.trim() }
      })
    } else {
      router.push({ path: localizedPath('/purchase-options'), query: { source: 'code' } })
    }
  } catch (e: unknown) {
    if (rejectInvalidCode(e)) return
    if (needsEmail.value && (e as { code?: number })?.code === 400) {
      error.value = t('code.freeInvalid')
    } else if (e && typeof e === 'object' && 'code' in e && 'msg' in e && typeof (e as any).msg === 'string') {
      error.value = (e as any).msg
    } else {
      error.value = t('code.errorNetwork')
    }
  } finally {
    loading.value = false
  }
}

const clearMessages = () => {
  invalidCode.value = false
  needsEmail.value = false
  sent.value = false
  emailCode.value = ''
  if (error.value) {
    error.value = ''
  showManageActivations.value = false
  }
  if (success.value) {
    success.value = ''
  }
}

const cursor = ref(0)
const selectionEnd = ref(0)
function syncCursor() {
  selectionEnd.value = codeInput.value?.selectionEnd ?? 0
  cursor.value = Math.min(codeInput.value?.selectionStart ?? code.value.length, 5)
}

function signIn() {
  const query = code.value.length === 6 ? { code: code.value } : {}
  const returnPath = router.resolve({ path: route.path, query }).fullPath
  sessionStorage.setItem('wristo:sso:return-path', returnPath)
  window.location.assign(buildSsoLoginUrl('store'))
}

const handleInput = () => {
  code.value = code.value.replace(/\D/g, '').slice(0, 6)
  clearMessages()
}

function pasteCode(event: ClipboardEvent) {
  if (loading.value) return
  pasteWatchCode(event, digits => {
    clearMessages()
    code.value = digits
  }, () => {
    clearMessages()
    code.value = ''
    codeInput.value?.focus()
    trackWatchStep('invalid_length')
    error.value = t('code.errorLength')
  })
}

const handleAlreadyPurchased = () => {
  router.push({ path: localizedPath('/activate'), query: { code: code.value || '' } })
}

const handleLearnMore = () => {
  showCodeHelpModal.value = true
}

// 如果 URL 中带有 _ptxn，则请求后端获取 6 位代码并自动继续
onMounted(async () => {
  trackWatchStep(route.query._ptxn ? 'resume' : route.query.code ? 'prefilled' : 'manual')
  code.value = parseWatchCode(route.query.code)

  const txnId = route.query._ptxn as string | undefined
  if (!txnId) return

  try {
    loading.value = true
    clearMessages()
    const six = parseWatchCode(await continuePurchase(txnId))
    if (!six) {
      error.value = t('code.errorInvalidRetrieved')
      return
    }
    code.value = six
    loading.value = false
    await handleContinue()
  } catch (err) {
    console.error('continuePurchase failed', err)
    error.value = t('code.errorContinuePurchase')
  } finally {
    loading.value = false
  }
})
</script>

<style scoped src="./watch-activation.css"></style>
