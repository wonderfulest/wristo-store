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
          <div class="digits">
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
              :aria-invalid="Boolean(error)"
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

          <div v-if="error" class="message error-message" role="alert">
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
            {{ loading ? t('code.checking') : t('code.continue') }}
            <el-icon aria-hidden="true"><Loading v-if="loading" class="is-loading" /><Right v-else /></el-icon>
          </button>
          <button type="button" class="btn outline" :disabled="loading" @click="handleAlreadyPurchased">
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
    <CodeDownloadDialog v-if="!route.query._ptxn" @dismiss="codeInput?.focus()" />
    <SmartwatchCodeHelpModal v-model="showCodeHelpModal" />
  </div>
</template>

<script setup lang="ts">
import { pasteWatchCode } from '@/utils/watchCode'
import { ref, computed, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { purchaseByCode, checkPurchaseByToken, continuePurchase } from '@/api/pay'
import { activationFeedback } from '@/utils/activationFeedback'
import { useShopOptionsStore } from '@/store/shopOptions'
import { useUserStore } from '@/store/user'
import { addLocaleToPath, useLocaleStore } from '@/store/locale'
import { useI18n } from '@/i18n'
import SmartwatchCodeHelpModal from '@/components/SmartwatchCodeHelpModal.vue'
import CodeDownloadDialog from '@/components/CodeDownloadDialog.vue'
import type { PurchaseData } from '@/types/purchase'
import type { CheckPurchaseResponse } from '@/types/purchase-check'
import { buildSsoLoginUrl } from '@/utils/ssoRedirect'
import { Right, CircleCheckFilled, Loading, QuestionFilled, ShoppingBag, User, WarningFilled } from '@element-plus/icons-vue'

const codeInput = ref<HTMLInputElement>()
const code = ref('')
const coupon = ref('')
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

const handleContinue = async () => {
  if (loading.value) return
  if (code.value.length !== 6) {
    error.value = t('code.errorLength')
    return
  }
  error.value = ''
  showManageActivations.value = false
  success.value = ''
  loading.value = true
  
  try {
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
    const purchaseData: PurchaseData = await purchaseByCode(code.value)
    if (purchaseData.activated) {
      success.value = t('code.successDefault')
      return
    }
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
    if (e && typeof e === 'object' && 'code' in e && 'msg' in e && typeof (e as any).msg === 'string') {
      error.value = (e as any).msg
    } else {
      error.value = t('code.errorNetwork')
    }
  } finally {
    loading.value = false
  }
}

const clearMessages = () => {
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
  const initialCode = route.query.code as string | undefined
  if (initialCode) {
    const six = (initialCode || '').toString().replace(/\D/g, '').slice(0, 6)
    if (six.length === 6) {
      code.value = six
    }
  }

  const txnId = route.query._ptxn as string | undefined
  if (!txnId) return

  try {
    loading.value = true
    clearMessages()
    const codeStr = await continuePurchase(txnId)
    // 保护性处理，只保留前6位数字
    const six = (codeStr || '').toString().replace(/\D/g, '').slice(0, 6)
    if (!six || six.length !== 6) {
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

<style scoped>
.code-input-page {
  display: grid;
  place-items: center;
  padding: 28px 3vw;
  background: #f3f6f5;
  color: #171a1d;
  font: 16px/1.45 -apple-system, BlinkMacSystemFont, "Helvetica Neue", sans-serif;
}
.content-container {
  position: relative;
  width: min(980px, 100%);
  display: grid;
  grid-template-columns: 43% 57%;
  overflow: hidden;
  background: white;
  border-radius: 30px;
  box-shadow: 0 20px 70px #21393110, 0 0 0 1px #15272108;
}
.product {
  position: relative;
  display: grid;
  place-items: center;
  overflow: hidden;
  isolation: isolate;
  background: radial-gradient(circle at 50% 45%, white, #e3f5ef 57%, #cce9df);
}
.product::before {
  content: '';
  position: absolute;
  width: 87%;
  aspect-ratio: 1;
  border-radius: 50%;
  border: 1px solid white;
  box-shadow: 0 0 0 44px #ffffff29, 0 0 0 45px #ffffff8c, 0 0 0 96px #ffffff21, 0 0 0 97px #ffffff70;
}
.watch { width: 70%; position: relative; mix-blend-mode: multiply; container-type: inline-size; }
.watch img { display: block; width: 100%; height: auto; }
.screen {
  position: absolute;
  top: 49%;
  left: 50%;
  transform: translate(-50%, -50%);
  width: 74%;
  aspect-ratio: 1;
  background: black;
  color: white;
  border-radius: 50%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
}
.screen small { font-size: max(6px, 4cqw); letter-spacing: .5cqw; color: #53e3bb; }
.screen b { font-size: 14cqw; margin: 2cqw 0; }
.screen em { font: max(7px, 5.5cqw) sans-serif; color: #bbb; }
.panel { min-width: 0; padding: 48px clamp(28px, 5vw, 60px); }
.code-logo { display: flex; align-items: center; gap: 4px; font: bold 24px/1 "Helvetica Neue", sans-serif; letter-spacing: -1px; margin-bottom: 34px; }
h1 { font-size: clamp(29px, 3.4vw, 36px); font-weight: 600; line-height: 1.15; letter-spacing: -.04em; margin: 0 0 10px; }
.desc { margin: 0; max-width: 360px; color: #60666b; }
.code-form { display: grid; gap: 12px; margin-top: 26px; }
.digits { position: relative; container-type: inline-size; margin: 0 -4px 12px; height: 64px; }
.slots { display: grid; grid-template-columns: repeat(6, 1fr); height: 100%; }
.slots span { display: grid; place-items: center; font-size: 29px; font-weight: 500; border: 1px solid #cdd5d6; border-radius: 12px; margin: 0 4px; }
.digits:focus-within .selected { background: #d9f3eb; }
.digits:focus-within .active { border-color: #008570; box-shadow: 0 0 0 3px #00857018; }
/* Keep a native input for selection, paste and autofill. The grid renders the digits. */
.digits:focus-within .active:empty::after { content: ''; height: 28px; width: 2px; background: #008570; }
#watch-code {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  box-sizing: border-box;
  border: none;
  outline: none;
  background: transparent;
  opacity: 0;
  font: 500 30px/1 Menlo, monospace;
  padding: 0;
  letter-spacing: calc(100cqw / 6 - 1ch);
}
.btn {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 9px;
  min-height: 49px;
  padding: 8px 14px;
  border: 1px solid #ccd7d4;
  border-radius: 13px;
  color: #314540;
  background: white;
  font: inherit;
  font-weight: 600;
  cursor: pointer;
}
.btn .el-icon { font-size: 20px; }
.btn.outline { background: #f0faf7; color: #006955; border-color: #97cfc1; }
.btn.primary { min-height: 54px; border: none; background: #007d69; color: white; font-size: 17px; }
.btn:hover:not(:disabled) { background: #d9f3eb; border-color: #008570; }
.btn.primary:hover:not(:disabled) { background: #006957; }
.btn:disabled { opacity: .65; cursor: wait; }
.premium { display: flex; justify-content: space-between; align-items: center; gap: 8px; border-top: 1px solid #e7eeeb; margin-top: 26px; padding-top: 21px; color: #43534f; font-size: 15px; }
.sign-in { flex-shrink: 0; min-height: 44px; background: #e6f3ee; color: #123f35; border: none; }
.message { display: flex; gap: 8px; align-items: center; font-size: 14px; overflow-wrap: anywhere; }
.error-message { color: #b42318; }
.success-message { color: #006955; }
.manage-activations { display: block; text-decoration: underline; }
.coupon-input { width: 100%; padding: 10px; border: 1px solid #ccd7d4; border-radius: 10px; }
@media (max-width: 760px) {
  .code-input-page { background: white; padding: 16px 0; }
  .content-container { display: block; width: min(100%, 480px); border-radius: 0; box-shadow: none; text-align: center; }
  .panel { padding: 14px 22px 0; }
  .product { background: white; margin-top: 40px; }
  .product::before { display: none; }
  .watch { width: 104px; }
  .code-logo { position: absolute; inset: 0 0 auto; justify-content: center; }
  h1 { font-size: clamp(24px, 7.4vw, 32px); }
  .desc { margin: auto; text-wrap: balance; font-size: 15px; }
  .code-form { gap: 10px; margin-top: 21px; }
  .digits { height: 57px; }
  .premium { font-size: 14px; margin-top: 20px; padding-top: 17px; }
}
@media (max-height: 820px) {
  .code-input-page { padding-block: 10px; }
  .panel { padding-block: 20px; }
  .code-logo { margin-bottom: 16px; }
  .code-form { margin-top: 16px; gap: 9px; }
  .digits { height: 54px; margin-bottom: 6px; }
  .premium { margin-top: 14px; padding-top: 12px; }
}
@media (max-width: 760px) and (max-height: 860px) {
  .panel { padding-block: 10px 0; }
  .watch { width: 88px; }
}
@media (max-height: 700px) {
  .code-logo { display: none; }
  .panel { padding-block: 8px; }
  .btn, .btn.primary { min-height: 44px; padding-block: 6px; }
  .code-form { gap: 6px; margin-top: 10px; }
  .premium { margin-top: 8px; padding-top: 8px; }
}
@media (max-width: 760px) and (max-height: 700px) {
  .product { display: none; }
  .panel { padding-inline: 16px; }
}
</style>
