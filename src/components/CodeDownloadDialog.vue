<template>
  <dialog ref="dialog" class="download-panel" aria-labelledby="download-title"
    aria-describedby="download-description" @click.self="dialog?.close()" @close="dismiss">
    <div class="panel-body">
      <div class="preview"><img src="/home-app-screen.jpg" alt="" /></div>
      <button type="button" class="close" :aria-label="t('appDownload.close')" @click="dialog?.close()">
        <Close aria-hidden="true" />
      </button>
      <h2 id="download-title">{{ t('appDownload.footerTitle') }}</h2>
      <p id="download-description">{{ t('appDownload.codeDescription') }}</p>
      <AppDownloadLinks v-if="downloads.hasLinks" compact />
      <button type="button" class="skip" @click="dialog?.close()">
        {{ t('appDownload.continueCode') }} <Right aria-hidden="true" />
      </button>
    </div>
  </dialog>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { Close, Right } from '@element-plus/icons-vue'
import { useCompanionAppsStore } from '@/store/companionApps'
import { useI18n } from '@/i18n'
import AppDownloadLinks from './AppDownloadLinks.vue'

const emit = defineEmits<{ dismiss: [] }>()
const { t } = useI18n()
const dialog = ref<HTMLDialogElement>()
const downloads = useCompanionAppsStore()
const storageKey = 'wristo.code.appPromptUntil'
const week = 7 * 24 * 60 * 60 * 1000

onMounted(async () => {
  try {
    if (Number(localStorage.getItem(storageKey)) > Date.now()) return
  } catch {
    // Storage may be disabled in private browsing.
  }
  await downloads.load()
  // A slow config response should never interrupt code entry.
  if (downloads.hasLinks && document.activeElement === document.body) {
    dialog.value?.showModal?.()
    dialog.value?.focus()
  }
})

function dismiss() {
  try {
    localStorage.setItem(storageKey, String(Date.now() + week))
  } catch {
    // Code entry remains available without persistent storage.
  }
  emit('dismiss')
}
</script>

<style scoped>
:global(html:has(.download-panel[open])) { overflow: hidden; }
.download-panel {
  outline: none;
  margin: auto;
  padding: 0;
  width: min(424px, 100% - 32px);
  max-width: none;
  max-height: calc(100dvh - 32px);
  border: 0;
  border-radius: 26px;
  color: #122f28;
  background: white;
  text-align: center;
  box-shadow: 0 24px 85px #05171240;
  overscroll-behavior: contain;
}
.download-panel::backdrop { background: #0d231f70; backdrop-filter: blur(3px); }
.preview {
  height: clamp(100px, 23dvh, 184px);
  overflow: hidden;
  background: repeating-radial-gradient(circle at 50% 100%, transparent 0 38px, #ffffff70 39px 40px),
    linear-gradient(125deg, #d4e9da, #f6efdb);
}
.preview img {
  box-sizing: border-box;
  width: min(54%, 228px);
  margin: 24px auto 0;
  border: 6px solid #171b19;
  outline: 2px solid #858882;
  border-radius: 36px;
  box-shadow: 0 9px 30px #152e294d;
  transform: rotate(-7deg);
}
button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  background: transparent;
  border: none;
  color: inherit;
  padding: 0;
  cursor: pointer;
}
button svg { width: 18px; height: 18px; }
button:focus-visible { outline: 2px solid #518371; outline-offset: 2px; }
.close { position: absolute; top: 12px; right: 12px; width: 38px; height: 38px; border-radius: 50%; background: #ffffffde; }
.close:hover { background: white; }
h2 { margin: 24px 12px 10px; font: bold clamp(24px, 7.2vw, 32px)/1.15 Georgia, serif; letter-spacing: -.03em; }
p { margin: auto; width: min(305px, 100% - 32px); color: #58665f; font-size: 15px; line-height: 1.5; }
.download-panel :deep(.app-download-links) { justify-content: center; margin: 22px 14px 8px; }
.download-panel :deep(.app-download-link) { flex: 1 1 0; max-width: 164px; min-width: 0; min-height: 52px; padding-inline: 4px; text-align: left; }
.skip { gap: 12px; min-height: 48px; margin-bottom: 12px; font-size: 15px; font-weight: 600; color: #175846; }
.skip:hover { text-decoration: underline; }
@media (max-width: 410px) {
  .preview { max-height: 164px; }
  .download-panel :deep(.app-download-link) { gap: 5px; }
  .download-panel :deep(.app-download-link strong) { font-size: clamp(13px, 4.2vw, 16px); }
}
@media (prefers-reduced-motion: no-preference) {
  .download-panel[open] { animation: reveal 200ms ease-out; }
  @keyframes reveal { from { opacity: 0; transform: translateY(10px); } }
}
</style>
