<script setup lang="ts">
import { useI18n } from '@/i18n'

defineProps<{ code?: string }>()
const { t } = useI18n()
</script>

<template>
  <div class="guide-banner">
    <small>{{
      t(code ? 'activation.watchCode' : 'installationSteps.eyebrow')
    }}</small>
    <strong>{{
      t(code ? 'activation.tipTitle' : 'installationSteps.title')
    }}</strong>
    <span v-if="code">{{ t('activation.tipDescription') }}</span>
    <svg aria-hidden="true" viewBox="0 0 130 110">
      <g :transform="`translate(69 55) rotate(${code ? 0 : 17})`">
        <g fill="none" stroke="#fff" opacity=".7">
          <circle r="53" />
          <circle r="65" />
          <circle r="78" />
        </g>
        <rect x="-22" y="-80" width="44" height="160" fill="#24645c" />
        <path d="M-16 -60V60M16 -60V60" stroke="#49847b" stroke-width="2" />
        <rect x="-41" y="-16" width="82" height="10" rx="3" fill="#102d2a" />
        <circle r="39" fill="#153534" />
        <circle r="36" stroke="#64837d" fill="#092321" />
        <circle
          r="31"
          stroke="#99e4c9"
          stroke-dasharray="1 5.49"
          stroke-width="3"
          fill="none"
        />
        <text
          v-if="code"
          text-anchor="middle"
          y="5"
          fill="white"
          font-size="13"
          font-weight="700"
        >
          {{ code }}
        </text>
        <g v-else>
          <path
            d="M-17 9L0 0 8 -20"
            stroke="white"
            stroke-width="4"
            stroke-linecap="round"
            fill="none"
          />
          <path d="M-5 -4L21 16" stroke="#ffb06e" stroke-width="1.5" />
          <circle r="3" fill="#ffb06e" />
        </g>
      </g>
    </svg>
  </div>
</template>

<style scoped>
.guide-banner {
  position: relative;
  overflow: hidden;
  display: grid;
  align-content: center;
  gap: 5px;
  min-height: 110px;
  padding: 16px clamp(96px, 34%, 136px) 16px 17px;
  border-radius: 18px;
  background: linear-gradient(115deg, #edf9f6, #d6f2e9);
  text-align: left;
  color: #132b28;
}
small {
  color: #006f60;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.1em;
  text-transform: uppercase;
}
strong {
  font-size: 20px;
  letter-spacing: -0.025em;
  line-height: 1.23;
}
span {
  font-size: 14px;
  line-height: 1.4;
  color: #425d56;
}
svg {
  position: absolute;
  width: 32%;
  height: 100%;
  max-width: 130px;
  right: 0;
  top: 50%;
  transform: translateY(-50%);
}
</style>
