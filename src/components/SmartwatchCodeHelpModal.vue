<template>
  <WristoDialog v-model="visible" sheet width="680px" :title="t('code.helpDialogTitle')">
    <div class="code-help-dialog">
      <div class="code-help-hero" aria-hidden="true">
        <div class="watch-visual">
          <div class="watch-strap watch-strap-top"></div>
          <div class="watch-face">
            <span class="watch-label">{{ t('code.helpWatchLabel') }}</span>
            <span class="watch-code">123456</span>
          </div>
          <div class="watch-strap watch-strap-bottom"></div>
        </div>
      </div>

      <div class="code-help-copy">
        <p class="code-help-eyebrow">{{ t('code.helpEyebrow') }}</p>
        <p class="code-help-lead">
          {{ t('code.helpLead') }}
        </p>

        <div class="code-help-steps" :aria-label="t('code.helpDetails')">
          <div class="code-help-step">
            <span class="step-icon">
              <el-icon aria-hidden="true"><Timer /></el-icon>
            </span>
            <div>
              <strong>{{ t('code.helpStepTrialTitle') }}</strong>
              <span>{{ t('code.helpStepTrialDesc') }}</span>
            </div>
          </div>
          <div class="code-help-step">
            <span class="step-icon">
              <el-icon aria-hidden="true"><Unlock /></el-icon>
            </span>
            <div>
              <strong>{{ t('code.helpStepUnlockedTitle') }}</strong>
              <span>{{ t('code.helpStepUnlockedDesc') }}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
    <template #footer>
      <el-button type="primary" @click="visible = false">{{ t('code.helpGotIt') }}</el-button>
    </template>
  </WristoDialog>
</template>

<script setup lang="ts">
import { ElButton, ElIcon } from 'element-plus'
import 'element-plus/es/components/button/style/css'
import 'element-plus/es/components/icon/style/css'
import WristoDialog from '@/components/overlay/WristoDialog.vue'
import { Timer, Unlock } from '@element-plus/icons-vue'
import { useI18n } from '@/i18n'

const visible = defineModel<boolean>({ required: true })
const { t } = useI18n()
</script>

<style scoped>
.code-help-dialog {
  display: grid;
  grid-template-columns: 36% 1fr;
  gap: 24px;
}

.code-help-hero {
  display: grid;
  place-items: center;
  overflow: hidden;
  border-radius: 16px;
  background: radial-gradient(ellipse at top, #f4f6ef, #dce6db);
}

.watch-visual {
  width: 154px;
  display: grid;
  justify-items: center;
  filter: drop-shadow(0 28px 34px rgba(15, 23, 42, 0.22));
}

.watch-strap {
  width: 70px;
  height: 74px;
  background: linear-gradient(180deg, #18202f, #0f172a);
  border-inline: 8px solid rgba(255, 255, 255, 0.07);
}

.watch-strap-top {
  border-radius: 26px 26px 14px 14px;
  margin-bottom: -12px;
}

.watch-strap-bottom {
  border-radius: 14px 14px 26px 26px;
  margin-top: -12px;
}

.watch-face {
  position: relative;
  z-index: 1;
  width: 154px;
  height: 154px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  border: 10px solid #101827;
  border-radius: 46px;
  color: #ecfeff;
  background:
    radial-gradient(circle at 28% 22%, rgba(255, 255, 255, 0.20), transparent 3rem),
    linear-gradient(145deg, var(--dialog-primary) 0%, #0f172a 72%);
  box-shadow:
    0 0 0 5px rgba(15, 23, 42, 0.12),
    0 20px 36px rgba(15, 23, 42, 0.28) inset;
}

.watch-label {
  color: rgba(236, 254, 255, 0.72);
  font-size: 0.72rem;
  font-weight: 800;
}

.watch-code {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", monospace;
  font-size: 1.56rem;
  font-weight: 850;
  letter-spacing: 0.12em;
}

.code-help-copy {
  display: flex;
  flex-direction: column;
  gap: 18px;

}

.code-help-eyebrow {
  margin: 0;
  color: var(--dialog-primary);
  font-size: 0.78rem;
  font-weight: 850;
  text-transform: uppercase;
}


.code-help-lead {
  margin: 0;
  color: #475467;
  font-size: 1rem;
  line-height: 1.65;
}

.code-help-steps {
  display: grid;
  gap: 12px;
}

.code-help-step {
  display: grid;
  grid-template-columns: 44px minmax(0, 1fr);
  gap: 12px;
  padding: 14px;
  border: 1px solid rgba(15, 107, 104, 0.12);
  border-radius: 16px;
  background: #f5f6f2;
}

.step-icon {
  width: 44px;
  height: 44px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 14px;
  color: var(--dialog-primary);
  background: rgba(15, 107, 104, 0.11);
}

.step-icon :deep(svg) {
  width: 22px;
  height: 22px;
}

.code-help-step strong {
  display: block;
  color: #0f172a;
  font-size: 0.98rem;
  line-height: 1.35;
}

.code-help-step span:not(.step-icon) {
  display: block;
  margin-top: 4px;
  color: var(--color-muted);
  font-size: 0.9rem;
  line-height: 1.45;
}

@media (max-width: 680px) {
  .code-help-dialog { grid-template-columns: 1fr; gap: 16px; }
  .code-help-hero { height: 142px; grid-template-rows: 100%; }
  .code-help-copy { gap: 12px; }
  .code-help-eyebrow { display: none; }
  .code-help-lead { font-size: 15px; line-height: 22px; }
  .code-help-step { grid-template-columns: 32px 1fr; gap: 10px; padding: 12px; }
  .step-icon { width: 32px; height: 32px; border-radius: 10px; }
  .watch-visual { transform: scale(.8); align-self: center; }
}
</style>
