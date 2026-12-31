<template>
  <div class="already-purchased-page commerce-page code-input-page">
    <div class="content-container commerce-panel">
      <div class="product" aria-hidden="true">
        <div class="watch">
          <img src="/images/activation-venu3.png" alt="" width="636" height="882" />
          <div class="screen">
            <small>{{ t('activation.watchCode') }}</small>
            <b>{{ watchDisplay }}</b>
            <em>wristo.io/code</em>
          </div>
        </div>
      </div>
      <section class="panel">
        <div class="code-logo"><img src="/logo.svg" alt="" width="26" height="26" />wristo</div>
        <h1>{{ t('activation.title') }}</h1>
        <p class="desc">{{ t('activation.description') }}</p>

        <GarminGuideBanner class="code-banner" :code="activationCode ? watchDisplay : '123456'" />
        <form class="activation-form code-form" @submit.prevent="handleActivation">
          <div class="input-group">
            <label for="purchase-email">{{ t('activation.emailLabel') }}</label>
            <div class="email-field">
              <el-icon aria-hidden="true"><Message /></el-icon>
              <input
                id="purchase-email"
                v-model="email"
                :readonly="loading"
                type="email"
                :placeholder="t('activation.emailPlaceholder')"
                required
                autocomplete="email"
                @input="clearMessages"
              />
            </div>
          </div>
          <div class="input-group">
            <label for="activation-code">{{ t('activation.codeLabel') }}</label>
            <div class="digits" :class="{ 'invalid-code': invalidCode }">
              <div class="slots" aria-hidden="true">
                <span
                  v-for="n in 6"
                  :key="n"
                  :class="{ active: n === cursor + 1, selected: n > cursor && n <= selectionEnd }"
                >{{ activationCode[n - 1] }}</span>
              </div>
              <input
                id="activation-code"
                :aria-invalid="invalidCode"
                ref="activationCodeInput"
                v-model="activationCode"
                :readonly="loading"
                type="text"
                inputmode="numeric"
                pattern="[0-9]{6}"
                maxlength="6"
                required
                autocomplete="one-time-code"
                @paste="pasteCode"
                @input="handleCodeInput"
                @selectionchange="syncCursor"
                @focus="syncCursor"
                @click="syncCursor"
                @keyup="syncCursor"
              />
            </div>
          </div>
          <p v-if="invalidCode" class="watch-code-error" role="alert">{{ error }}</p>
          <button type="button" class="help-link-inline" @click="showCodeHelpModal = true">
            <el-icon aria-hidden="true"><QuestionFilled /></el-icon>
            {{ t('activation.codeMissing') }}
          </button>
          <button type="submit" class="btn primary activation-btn commerce-primary-action" :disabled="loading || !isFormValid" :aria-busy="loading">
            {{ loading ? t('activation.submitting') : t('activation.submit') }}
            <el-icon aria-hidden="true"><Loading v-if="loading" class="is-loading" /><Right v-else /></el-icon>
          </button>
          <div v-if="error && !invalidCode" class="message error-message" role="alert">
            <el-icon class="message-icon" aria-hidden="true"><WarningFilled /></el-icon>
            <div class="message-text">{{ error }}
              <RouterLink v-if="showManageActivations" :to="addLocaleToPath('/user/activation-records', locale)" class="manage-activations">{{ t('activations.manage') }} →</RouterLink>
            </div>
          </div>
          <div v-if="success" class="message success-message" role="status">
            <el-icon class="message-icon" aria-hidden="true"><CircleCheckFilled /></el-icon>
            <div class="message-text">{{ successMessage }}</div>
          </div>
        </form>
        <p class="sync-note">
          <el-icon aria-hidden="true"><Refresh /></el-icon>
          {{ t('activation.syncNote') }}
        </p>
        <div class="install-entry">
          {{ t('activation.notInstalled') }}
          <button type="button" class="install-guide" @click="showGuide = true">
            {{ t('activation.setupHelp') }} ›
          </button>
        </div>
        <AppReferral entry="unlock" />
      </section>
    </div>
    <WristoDialog v-model="showGuide" sheet width="520px" :title="t('activation.setupHelp')">
      <GarminInstallationSteps action="back" @installed="focusActivationCode" @trouble="goToInstallHelp" />
    </WristoDialog>
    <SmartwatchCodeHelpModal v-model="showCodeHelpModal" />
  </div>
</template>

<script setup lang="ts">
import AppReferral from '@/components/AppReferral.vue'
import { ElIcon } from 'element-plus'
import 'element-plus/es/components/icon/style/css'
import { isInvalidWatchCode, parseWatchCode, pasteWatchCode } from '@/utils/watchCode'
import { ref, computed, nextTick, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { activatePurchase } from '@/api/pay'
import { activationFeedback } from '@/utils/activationFeedback'
import { addLocaleToPath } from '@/store/locale'
import { ElMessage } from 'element-plus'
import SmartwatchCodeHelpModal from '@/components/SmartwatchCodeHelpModal.vue'
import type { CheckPurchaseResponse } from '@/types/purchase-check'
import { useUserStore } from '@/store/user'
import WristoDialog from '@/components/overlay/WristoDialog.vue'
import { Loading, Message, QuestionFilled, Refresh, Right, CircleCheckFilled, WarningFilled } from '@element-plus/icons-vue'
import { useI18n } from '@/i18n'
import GarminGuideBanner from '@/components/GarminGuideBanner.vue'
import GarminInstallationSteps from '@/components/GarminInstallationSteps.vue'

const userStore = useUserStore()
const route = useRoute()
const router = useRouter()
const email = ref('')
const activationCode = ref('')
const loading = ref(false)
const invalidCode = ref(false)
const error = ref('')
const showManageActivations = ref(false)
const success = ref(false)
const successMessage = ref('')
const showCodeHelpModal = ref(false)
const activationCodeInput = ref<HTMLInputElement | null>(null)
const { t, locale } = useI18n()

const showGuide = ref(false)
const watchDisplay = computed(() => {
  const digits = activationCode.value.padEnd(6, '–')
  return digits.slice(0, 3) + ' ' + digits.slice(3)
})

const cursor = ref(0)
const selectionEnd = ref(0)
function syncCursor() {
  selectionEnd.value = activationCodeInput.value?.selectionEnd ?? 0
  cursor.value = Math.min(activationCodeInput.value?.selectionStart ?? activationCode.value.length, 5)
}

const isFormValid = computed(() => {
  return /^[^\s@]+@[^\s@]+$/.test(email.value) && activationCode.value.length === 6
})

function clearMessages() {
  invalidCode.value = false
  error.value = ''
  showManageActivations.value = false
  success.value = false
}

async function focusActivationCode() {
  showGuide.value = false
  await nextTick()
  activationCodeInput.value?.focus()
  activationCodeInput.value?.scrollIntoView({ behavior: 'smooth', block: 'center' })
}

function goToInstallHelp() {
  router.push(addLocaleToPath('/support/install-sync', locale.value))
}

function pasteCode(event: ClipboardEvent) {
  if (loading.value) return
  pasteWatchCode(event, digits => {
    clearMessages()
    activationCode.value = digits
  }, () => {
    clearMessages()
    activationCode.value = ''
    error.value = t('activation.errorCodeInvalid')
  })
}

function handleCodeInput() {
  activationCode.value = activationCode.value.replace(/\D/g, '').slice(0, 6)
  clearMessages()
}

// 如果用户已登录，自动填入用户邮箱
onMounted(() => {
  if (userStore.userInfo && userStore.userInfo.email) {
    email.value = userStore.userInfo.email
  }
  activationCode.value = parseWatchCode(route.query.code)
})

async function handleActivation() {
  if (loading.value) return
  error.value = ''
  showManageActivations.value = false
  success.value = false

  if (!email.value.trim()) {
    error.value = t('activation.errorEmailRequired')
    return
  }

  if (activationCode.value.length !== 6) {
    error.value = t('activation.errorCodeInvalid')
    return
  }

  loading.value = true
  try {
    const purchaseResult: CheckPurchaseResponse = await activatePurchase(email.value, activationCode.value)
    if (purchaseResult && purchaseResult.isPurchase) {
      success.value = true

      // 根据返回值判断激活类型
      if (purchaseResult.subscription) {
        // 通过订阅计划激活
        const subscriptionName = purchaseResult.subscription.name || t('activation.subscriptionFallback')
        successMessage.value = t('activation.successSubscription', { name: subscriptionName })
        ElMessage.success(t('activation.toastSubscription', { name: subscriptionName }))
      } else if (purchaseResult.purchase) {
        // 通过产品购买激活
        successMessage.value = t('activation.successProduct')
        ElMessage.success(t('activation.toastProduct'))
      } else {
        // 默认激活成功消息
        successMessage.value = t('activation.successDefault')
        ElMessage.success(t('activation.toastDefault'))
      }
    } else {
      const feedback = activationFeedback(purchaseResult)
      error.value = feedback.key ? t(feedback.key) : feedback.message || t('activation.errorNotFound')
      showManageActivations.value = feedback.manage
    }
  } catch (e: any) {
    if (isInvalidWatchCode(e)) {
      activationCode.value = ''
      invalidCode.value = true
      error.value = t('activation.errorInvalidCode')
      void nextTick(() => {
        activationCodeInput.value?.focus()
        syncCursor()
        navigator.vibrate?.(35)
      })
    } else if (e && typeof e === 'object' && 'code' in e && 'msg' in e && typeof e.msg === 'string') {
      const feedback = activationFeedback(e)
      error.value = feedback.key ? t(feedback.key) : feedback.message || t('activation.errorNetwork')
      showManageActivations.value = feedback.manage
    } else {
      error.value = t('activation.errorNetwork')
    }
  } finally {
    loading.value = false
  }
}

</script>

<style scoped src="./watch-activation.css"></style>
<style scoped>
.already-purchased-page { --commerce-page-width: 100%; --commerce-panel-border: none; }
.panel { padding: 40px clamp(28px, 4.5vw, 54px); }
.code-logo { margin-bottom: 26px; }
.desc { max-width: 395px; }
.activation-form { margin-top: 21px; }
.input-group { margin-bottom: 9px; min-width: 0; text-align: left; }
label { display: block; margin-bottom: 8px; font-weight: 600; font-size: 15px; }
.email-field {
  display: flex;
  align-items: center;
  gap: 12px;
  height: 54px;
  padding: 0 16px;
  border: 1px solid #c5d1cd;
  border-radius: 12px;
  color: #627973;
  font-size: 20px;
}
.email-field:focus-within { border-color: #008570; box-shadow: 0 0 0 3px #00857018; }
.email-field input { min-width: 0; flex: 1; border: none; background: transparent; color: #132422; font-size: 16px; outline: none; box-shadow: none; }
.digits { height: 59px; margin-bottom: 0; }
.slots span { font-size: 26px; background: #f8fbfa; color: #142622; }
.btn.primary:disabled { opacity: 1; background: #507f77; cursor: not-allowed; }
.activation-form:invalid .primary { background: #507f77; }
.help-link-inline { min-height: 44px; display: flex; align-items: center; justify-content: center; gap: 6px; margin-block: -8px; }
.install-guide, .help-link-inline {
  background: transparent;
  border: none;
  padding: 0;
  color: #007362;
  font: inherit;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
}
.install-guide:hover, .help-link-inline:hover { text-decoration: underline; }
.install-guide { min-height: 44px; }
.install-entry { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 0 8px; margin-top: 20px; padding-top: 10px; border-top: 1px solid #e5ebe9; font-size: 14px; color: #566864; }
.code-banner { margin-top: 18px; }
.sync-note {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  font-size: 14px;
  line-height: 1.5;
  color: #576963;
  text-align: left;

  margin: 23px 0 0;
  padding-top: 19px;
}
.sync-note .el-icon { font-size: 20px; color: #007d69; }
@media (max-width: 760px) {
  .panel { padding: 10px 22px 0; }
  .product, .code-logo { display: none; }
  .panel { text-align: left; }
  h1 { font-size: 25px; }
  .desc { margin: 0; text-wrap: wrap; }
  .input-group + .input-group { margin-top: 6px; }
  .activation-form { margin-top: 16px; }
  .input-group { margin-bottom: 6px; }
  label { font-size: 14px; margin-bottom: 7px; }
  .email-field { height: 49px; }
  .digits { height: 51px; }
  .slots span { font-size: 23px; margin-inline: 3px; }
  .sync-note { font-size: 13px; margin-top: 16px; padding-top: 15px; gap: 10px; }
}
@media (max-height: 900px) {
  .code-input-page { padding-block: 10px; }
  .panel { padding-block: 18px; }
  .code-logo { margin-bottom: 15px; }
  .activation-form { margin-top: 14px; gap: 9px; }
  .input-group { margin-bottom: 4px; }
  .sync-note { margin-top: 14px; padding-top: 12px; }
}
@media (max-height: 800px) {
  .code-logo { display: none; }
  .product { margin-top: 0; }
  .panel { padding-block: 8px; }
  .email-field, .digits { height: 48px; }
  .btn, .btn.primary { min-height: 44px; padding-block: 7px; }
}
@media (max-width: 760px) and (max-height: 760px) {
  .product { display: none; }
  .panel { padding-inline: 16px; }
}
</style>
