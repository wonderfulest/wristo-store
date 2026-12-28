<script setup lang="ts">
import { computed, ref } from 'vue'
import { useI18n } from '@/i18n'
import { setProductPreference } from '@/api/product-preferences'
import type { DailyFace } from '@/api/visual'
import type { Preference } from '@/components/discovery/preferences'
import { useUserStore } from '@/store/user'
import { localizeProduct } from '@/utils/productLocalization'

const props = defineProps<{ product: DailyFace }>()
const { locale } = useI18n()
const user = useUserStore()
const zh = computed(() => locale.value.startsWith('zh'))
const choice = ref<Preference | null>(props.product.visualPreference === 'like' ? 'like' : null)
const saving = ref(false)
const labels = computed(() => zh.value ? { like: '喜欢', dislike: '不喜欢' } : { like: 'Like', dislike: 'Dislike' })

async function choose(value: Preference) {
  if (saving.value || !user.token) return
  const session = user.token
  const next = choice.value === value ? null : value
  saving.value = true
  try {
    await setProductPreference(props.product.appId, next)
    if (user.token === session) choice.value = next
  } catch {
    // The existing preference client reports the error. Preserve the last saved choice.
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <div class="face-preference" role="group" :aria-label="localizeProduct(product, locale).name" :aria-busy="saving">
    <button v-for="(label, value) in labels" :key="value" type="button" :aria-pressed="choice === value"
      :disabled="saving" :title="choice === value ? (zh ? '撤销' : 'Undo') : label" @click="choose(value)">
      <svg :class="{ down: value === 'dislike' }" viewBox="0 0 24 24" fill="none" stroke="currentColor"
        stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">
        <path d="M6 10v11H2V10zM6 10c3-1 5-4 6-8 3 0 4 2 3 7h5c1.5 0 2.25 1.2 2 2.5l-2 7.5c-.3 1.2-1.2 2-2.5 2H10l-4-1" />
      </svg>
      {{ label }}
    </button>
  </div>
</template>

<style scoped>
.face-preference { display: flex; gap: 6px; margin-top: 9px; }
button { display: inline-flex; align-items: center; justify-content: center; gap: 5px; min-height: 36px; padding: 0 12px;
  color: var(--color-muted); font: inherit; font-size: 13px; border-radius: 18px; border: 1px solid var(--color-line);
  background: var(--color-surface); cursor: pointer; }
button:hover, button:focus-visible { color: var(--color-brand); border-color: currentColor; }
button[aria-pressed=true] { background: #086858; color: #fff; border-color: #086858; }
button:disabled { opacity: .65; cursor: wait; }
svg { width: 15px; height: 15px; }
.down { transform: rotate(180deg); }
@media (max-width: 540px) {
  .face-preference { flex-wrap: wrap; gap: 4px; }
  button { flex: 1; padding: 0 4px; gap: 3px; font-size: 12px; min-height: 38px; white-space: nowrap; }
}
</style>
