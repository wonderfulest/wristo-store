<template>
  <main class="subscription-cancel">
    <div class="renewal">
      <RouterLink :to="management">{{ t('subscriptionManagement.back') }}</RouterLink>
      <h1>{{ t('subscriptionManagement.manage') }}</h1>
      <section v-if="plan?.paddleSubId">
        <h2>{{ canPause ? t('subscriptionManagement.cancelTitle') : plan.name || 'Wristo Premium' }}</h2>
        <p>{{ t(canPause ? 'subscriptionManagement.cancelDetail' : 'subscriptionManagement.inPortal') }}</p>
        <a class="portal-link" :href="portal" target="_blank" rel="noopener noreferrer">
          {{ t(canPause ? 'subscriptionManagement.portal' : 'subscriptionManagement.managePortal') }}
        </a>
      </section>
      <section v-else>
        {{ t('subscriptionManagement.platform') }}
      </section>

      <section v-if="canPause">
        <h2>{{ t('subscriptionManagement.pauseTitle') }}</h2>
        <p>{{ t('subscriptionManagement.pauseDetail') }}</p>
        <fieldset :disabled="loading">
          <legend>{{ t('subscriptionManagement.reason') }}</legend>
          <div class="choices">
            <label v-for="value in reasons" :key="value">
              <input v-model="reason" type="radio" name="reason" :value="value" />
              {{ t('subscriptionManagement.' + value) }}
            </label>
          </div>
          <textarea v-if="reason === 'other'" v-model="details" maxlength="500" rows="3"
            :aria-label="t('subscriptionManagement.feedback')" :placeholder="t('subscriptionManagement.feedback')" />
        </fieldset>
        <p v-if="failed" class="pause-error" role="alert">{{ t('subscriptionManagement.failed') }}</p>
        <button type="button" class="pause-button" :disabled="loading" @click="dialog?.showModal()">
          {{ t('subscriptionManagement.review') }}
        </button>
        <dialog ref="dialog" aria-labelledby="pause-title">
          <h2 id="pause-title">{{ t('subscriptionManagement.pauseTitle') }}</h2>
          <p>{{ t('subscriptionManagement.pauseDetail') }}</p>
          <div class="actions">
            <button type="button" autofocus @click="dialog?.close()">{{ t('subscriptionManagement.keep') }}</button>
            <button type="button" class="confirm" :disabled="loading" @click="confirmPause">{{ t('subscriptionManagement.confirm') }}</button>
          </div>
        </dialog>
      </section>
    </div>
  </main>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { pauseSubscription } from '@/api/subscription'
import { useI18n } from '@/i18n'
import { addLocaleToPath } from '@/store/locale'
import { useUserStore } from '@/store/user'
import { getPaddleCustomerPortalUrl } from '@/utils/paddlePortal'

const user = useUserStore()
const router = useRouter()
const { t, locale } = useI18n()
const portal = getPaddleCustomerPortalUrl()
const plan = computed(() => user.userInfo?.subscription)
const management = computed(() => addLocaleToPath('/subscription-management', locale.value))
const canPause = computed(() => !!plan.value?.paddleSubId && plan.value.status === 'active'
  && !plan.value.scheduledChangeAction && !plan.value.scheduledChangeEffectiveAt)
const dialog = ref<HTMLDialogElement>()
const reasons = ['customer-service', 'low-quality', 'missing-features', 'switching-service',
  'too-complex', 'too-expensive', 'unused', 'other']
const reason = ref('')
const details = ref('')
const loading = ref(false)
const failed = ref(false)

let generation = 0
watch([() => user.token, () => user.userInfo?.id, () => plan.value?.paddleSubId, canPause], () => {
  generation++
  dialog.value?.close()
  reason.value = details.value = ''
  loading.value = failed.value = false
}, { flush: 'sync' })
onBeforeUnmount(() => { generation++ })

async function confirmPause() {
  const id = plan.value?.paddleSubId
  if (!dialog.value?.open || !id || !canPause.value || loading.value) return
  dialog.value.close()
  const attempt = generation
  loading.value = true
  failed.value = false
  try {
    const result = await pauseSubscription(id, reason.value === 'other' ? details.value.trim() : reason.value)
    if (attempt !== generation) return
    const scheduled = result?.status === 'active' && result.scheduledChangeAction === 'pause'
      && !!result.scheduledChangeEffectiveAt && Number.isFinite(Date.parse(result.scheduledChangeEffectiveAt))
    const paused = result?.status === 'paused' && !result.scheduledChangeAction && !result.scheduledChangeEffectiveAt
    if (result?.paddleSubId !== id || !(scheduled || paused)) {
      failed.value = true
      return
    }
    // Keep the confirmed state even if the profile refresh on navigation fails.
    if (user.userInfo) user.userInfo.subscription = result
    await router.replace(management.value)
  } catch {
    if (attempt === generation) failed.value = true
  } finally {
    if (attempt === generation) loading.value = false
  }
}
</script>

<style scoped>
.subscription-cancel { color: #203532; background: #f5f8f8; min-height: 78vh; }
.renewal { max-width: 660px; margin: auto; padding: 32px 18px 56px; }
a { color: #06665d; text-underline-offset: 3px; }
h1 { font-size: clamp(1.7rem, 5vw, 2.2rem); margin: 14px 0 24px; }
section, dialog { padding: clamp(18px, 4vw, 28px); border-radius: 16px; border: 1px solid #dce6e4; background: #fff; }
section + section { margin-top: 16px; }
h2 { margin: 0; font-size: 1.2rem; line-height: 1.35; }
p { line-height: 1.55; font-size: .97rem; margin: 10px 0 18px; color: #475f5d; }
button, .portal-link {
  padding: 10px 16px; min-height: 44px; box-sizing: border-box; font: inherit; font-weight: 600;
  background: white; color: #07665e; border: 1px solid #14796e; border-radius: 10px; cursor: pointer;
}
button:disabled { opacity: .55; cursor: wait; }
.portal-link, .confirm { display: inline-flex; align-items: center; background: #07665e; color: #fff; text-decoration: none; }
fieldset { border: 0; margin: 0 0 16px; min-width: 0; padding: 0; }
legend { font-weight: 600; margin-bottom: 6px; }
.choices { display: grid; grid-template-columns: repeat(auto-fit, minmax(185px, 1fr)); gap: 0 12px; }
label { display: flex; gap: 9px; min-height: 40px; align-items: center; cursor: pointer; }
input { accent-color: #07665e; width: 17px; height: 17px; }
textarea { width: 100%; box-sizing: border-box; padding: 12px; border: 1px solid #94aba9; border-radius: 8px; font: inherit; }
.pause-error { color: #a93326; }
dialog { margin: auto; width: min(440px, 92vw); box-sizing: border-box; color: inherit; }
dialog::backdrop { background: #081e2480; }
.actions { display: flex; justify-content: flex-end; gap: 12px; flex-wrap: wrap; }
</style>
