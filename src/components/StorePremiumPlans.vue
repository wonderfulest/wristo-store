<template>
  <section v-if="user.userInfo?.subscription?.paddleSubId" class="plans">
    <button @click="openPaddleCustomerPortal">{{ zh ? '管理 Paddle 订阅' : 'Manage Paddle subscription' }}</button>
    <RouterLink :to="addLocaleToPath('/subscription-management', locale.currentLocale)">
      {{ t('subscriptionManagement.title') }}
    </RouterLink>
  </section>
  <section v-else-if="plans.length && !hasPremiumEntitlement(user.userInfo)" class="plans">
    <h2>{{ zh ? '按月或按年订阅 Wristo Premium' : 'Subscribe to Wristo Premium' }}</h2>
    <p>{{ zh ? '订阅期间畅享全部表盘。自动续费，可随时在 Paddle 取消，权益保留至已付费周期结束。' :
      'Access all watch faces while subscribed. Renews automatically. Cancel in Paddle anytime and keep access through the paid period.' }}</p>
    <div class="choices">
      <button v-for="plan in plans" :key="plan.id" :class="{ annual: plan.planCode !== monthlyCode }" :disabled="busy || paid" @click="buy(plan)">
        <span v-if="plan.planCode !== monthlyCode" class="trial">{{ zh ? '推荐年付' : 'Recommended · Annual' }}</span>
        <span v-if="plan.planCode === trialCode" class="trial">
          {{ zh ? '免费试用 1 个月，之后' : '1 month free, then' }}
        </span>
        <strong>{{ format(plan) }}</strong>
        {{ plan.planCode === monthlyCode ? (zh ? '/ 月' : '/ month') : (zh ? '/ 年' : '/ year') }}
      </button>
    </div>
    <p v-if="showTrial">{{ zh
      ? '年付试用每个 Wristo 账号限一次，需绑定付款方式。试用结束前取消不扣费，否则到期自动收取年费。'
      : 'Annual trial available once per Wristo account. Payment method required. Cancel before the trial ends to avoid the annual charge.' }}</p>
    <p v-if="failed" role="alert">{{ zh ? '无法确认试用资格，请刷新后重试。' : 'Unable to verify trial eligibility. Please refresh and try again.' }}</p>
    <p v-if="paid" role="status">{{ t('membership.checkoutRefreshPending') }}</p>
    <p v-else-if="!user.token">{{ zh ? '选择方案后登录购买' : 'Select a plan to sign in and subscribe.' }}</p>
  </section>
</template>

<script setup lang="ts">
import { computed, watch, onBeforeUnmount, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { getActivePlans, createPremiumCheckout, premiumTrialEligible, type SubscriptionPlan } from '@/api/subscription'
import { requireCheckoutAdmission } from '@/api/purchase'
import { useUserStore } from '@/store/user'
import { addLocaleToPath, useLocaleStore } from '@/store/locale'
import { hasPremiumEntitlement } from '@/utils/entitlements'
import { initializePaddle, loadPaddle } from '@/utils/paddle'
import { openPaddleCustomerPortal } from '@/utils/paddlePortal'
import { buildSsoLoginUrl } from '@/utils/ssoRedirect'
import { useI18n } from '@/i18n'

const user = useUserStore()
const locale = useLocaleStore()
const zh = computed(() => locale.currentLocale === 'zh')
const { t } = useI18n()
const catalog = ref<SubscriptionPlan[]>([])
const eligible = ref<boolean | null>(null)
const failed = ref(false)
const trialCode = 'store_premium_yearly_trial'
const monthlyCode = 'store_premium_monthly'
const hasTrial = computed(() => catalog.value.some(p => p.planCode === trialCode))
const showTrial = computed(() => hasTrial.value && eligible.value === true)
const plans = computed(() => catalog.value.filter(p => {
  if (p.planCode === monthlyCode) return true
  if (hasTrial.value && eligible.value === null) return false
  return p.planCode === (showTrial.value ? trialCode : 'store_premium_yearly')
}))
const busy = ref(false)
const paid = ref(false)
let disposed = false
onBeforeUnmount(() => { disposed = true })
const codes = [monthlyCode, 'store_premium_yearly', trialCode]
const format = (plan: SubscriptionPlan) => new Intl.NumberFormat(locale.currentLocale, {
  style: 'currency', currency: plan.currencyCode
}).format(plan.discountPrice ?? plan.originalPrice)

const hasPlan = computed(() => !!user.userInfo?.subscription?.paddleSubId || hasPremiumEntitlement(user.userInfo))
watch([() => user.token, hasPlan], async ([owner, alreadySubscribed], _, onCleanup) => {
  let stale = false
  onCleanup(() => { stale = true })
  catalog.value = []
  eligible.value = null
  failed.value = busy.value = paid.value = false
  if (alreadySubscribed) return
  try {
    const list = await getActivePlans()
    if (stale) return
    catalog.value = list.filter(p => codes.includes(p.planCode) && p.paddlePriceId?.startsWith('pri_'))
      .sort((a,b) => b.durationDays - a.durationDays)
    if (!hasTrial.value) return
    const result = owner ? await premiumTrialEligible() : true
    if (!stale && typeof result === 'boolean') eligible.value = result
  } catch {
    if (!stale) failed.value = true
  }
}, { immediate: true })

async function buy(plan: SubscriptionPlan) {
  if (busy.value || paid.value) return
  const owner = user.token
  if (!owner) {
    window.location.href = buildSsoLoginUrl('store')
    return
  }
  busy.value = true
  try {
    await requireCheckoutAdmission()
    await loadPaddle()
    if (disposed || user.token !== owner) return
    const transactionId = await createPremiumCheckout(plan.planCode)
    if (disposed || user.token !== owner) return
    initializePaddle(window.Paddle, async event => {
      if (disposed || user.token !== owner) return
      if (event.name === 'checkout.closed' || event.name === 'checkout.error') busy.value = false
      if (event.name !== 'checkout.completed' || event.data?.transaction_id !== transactionId) return
      paid.value = true
      for (const delay of [0, 1500, 3000, 6000]) {
        await new Promise(resolve => setTimeout(resolve, delay))
        if (disposed || user.token !== owner || hasPremiumEntitlement(await user.getUserInfo())) break
      }
    })
    await window.Paddle.Checkout.open({ transactionId, customer: { email: user.userInfo?.email } })
  } catch {
    busy.value = false
    ElMessage.error(t('membership.checkoutLoadFailed'))
  }
}
</script>

<style scoped>
.plans { max-width: 660px; margin: 2rem auto; text-align: center; padding: 0 1rem; }
.plans h2 { font-size: 1.25rem; }
.plans a { display: block; margin-top: 12px; color: inherit; text-underline-offset: 3px; }
.plans p { font-size: .92rem; line-height: 1.55; margin: .75rem auto; }
.choices { display: flex; flex-wrap: wrap; gap: .75rem; }
.plans button { flex: 1 1 180px; padding: 1rem; border: 1px solid currentColor; color: inherit; background: transparent; border-radius: 14px; cursor: pointer; }
.trial { display: block; font-weight: 600; margin-bottom: .4rem; }
.plans strong { font-size: 1.3rem; margin-right: .3rem; }
.plans button.annual { background: #164fc9; color: white; border-color: #164fc9; }
.plans button.annual:hover { background: #103d9f; }
.plans button:hover { background: rgba(100, 130, 200, .12); }
.plans button:disabled { opacity: .55; cursor: wait; }
</style>
