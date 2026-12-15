<script setup lang="ts">
import GarminGuideBanner from './GarminGuideBanner.vue'
import { useI18n } from '@/i18n'

withDefaults(
  defineProps<{
    showOpenAction?: boolean
    action?: 'continue' | 'back'
  }>(),
  {
    showOpenAction: false,
  },
)

defineEmits<{
  (event: 'open'): void
  (event: 'installed'): void
  (event: 'trouble'): void
}>()

const { t } = useI18n()
const steps = [
  ['installationSteps.openConnectIq', 'installationSteps.find'],
  ['installationSteps.tapInstall', 'installationSteps.choose'],
  ['installationSteps.waitForSync', 'installationSteps.nearby'],
  ['installationSteps.selectWatchFace', 'installationSteps.list'],
] as const
</script>

<template>
  <section class="installation-card" :aria-label="t('installationSteps.title')">
    <GarminGuideBanner />
    <ol>
      <li v-for="[title, hint] in steps" :key="title">
        <strong>{{ t(title) }}</strong>
        <span>{{ t(hint) }}</span>
      </li>
    </ol>
    <button
      v-if="showOpenAction"
      type="button"
      class="primary"
      @click="$emit('open')"
    >
      {{ t('installationSteps.openAction') }}
    </button>
    <button
      type="button"
      class="installed-action"
      :class="{ primary: !showOpenAction }"
      @click="$emit('installed')"
    >
      {{
        t(
          action === 'continue'
            ? 'installationSteps.continue'
            : action === 'back'
              ? 'installationSteps.back'
              : 'installationSteps.installed',
        )
      }}
      <span v-if="action === 'continue'" aria-hidden="true"> →</span>
    </button>
    <button type="button" @click="$emit('trouble')">
      {{ t('installationSteps.trouble') }} ›
    </button>
  </section>
</template>

<style scoped>
.installation-card {
  text-align: left;
  color: #132b28;
  width: 100%;
}
ol {
  margin: 22px 0;
  padding: 0;
  list-style: none;
  counter-reset: step;
}
li {
  position: relative;
  padding: 3px 0 0 42px;
  font-size: 15px;
  line-height: 1.4;
}
li + li {
  margin-top: 18px;
}
li::before {
  counter-increment: step;
  content: counter(step);
  position: absolute;
  left: 0;
  top: 0;
  display: grid;
  place-items: center;
  width: 28px;
  height: 28px;
  border-radius: 50%;
  color: #006e5e;
  background: #e5f6f1;
  font-size: 13px;
  font-weight: 700;
}
li:not(:last-child)::after {
  content: '';
  position: absolute;
  left: 13px;
  top: 31px;
  bottom: -15px;
  width: 2px;
  background: #d9eee8;
}
li span {
  display: block;
  margin-top: 3px;
  color: #576965;
  font-size: 14px;
}
button {
  width: 100%;
  min-height: 46px;
  border: 0;
  background: transparent;
  color: #007362;
  font: inherit;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
}
button:hover {
  text-decoration: underline;
}
.primary {
  background: #007969;
  color: white;
  border-radius: 14px;
  min-height: 49px;
  font-size: 16px;
}
.primary:hover {
  background: #006957;
  text-decoration: none;
}
</style>
