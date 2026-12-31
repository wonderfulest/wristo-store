<template>
  <dialog ref="dialog" class="download-panel" aria-labelledby="download-title"
    aria-describedby="download-description" @click.self="dialog?.close()" @close="emit('dismiss')">
    <div class="panel-body">
      <div class="preview"><img src="/home-app-screen.jpg" alt="" /></div>
      <button type="button" class="close" :aria-label="t('appDownload.close')" @click="dialog?.close()">
        <Close aria-hidden="true" />
      </button>
      <h2 id="download-title">{{ t('appDownload.footerTitle') }}</h2>
      <p id="download-description">{{ t('appDownload.codeDescription') }}</p>
      <AppDownloadLinks v-if="downloads.hasLinks" @store-click="key => codeEntry && trackReferral('unlock', 0, key)" />
      <button type="button" class="skip" @click="dialog?.close()">
        {{ t(codeEntry ? 'appDownload.continueCode' : 'appDownload.continueBrowsing') }} <Right aria-hidden="true" />
      </button>
      <button type="button" class="never" @click="optOut">{{ t('appDownload.never') }}</button>
    </div>
  </dialog>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { Close, Right } from '@element-plus/icons-vue'
import { useCompanionAppsStore } from '@/store/companionApps'
import { useI18n } from '@/i18n'
import AppDownloadLinks from './AppDownloadLinks.vue'

import { trackReferral } from '@/api/appReferral'
const props = defineProps<{ codeEntry?: boolean }>()
const emit = defineEmits<{ dismiss: [] }>()
const { t } = useI18n()
const dialog = ref<HTMLDialogElement>()
const downloads = useCompanionAppsStore()
const storageKey = 'wristo.appDownload.optOut'

const shownKey = 'wristo.appDownload.shown'

onMounted(async () => {
  try {
    if (localStorage.getItem(shownKey) === 'true' || localStorage.getItem(storageKey) === 'true') return
  } catch {
    // Storage may be disabled in private browsing.
  }
  await downloads.load()
  // A slow config response should never interrupt code entry.
  if (downloads.hasLinks && !document.activeElement?.matches('input, textarea, select, [contenteditable], dialog[open] *')) {
    dialog.value?.showModal?.()
    if (!dialog.value?.open) return
    if (props.codeEntry) trackReferral('unlock', 0, 'show')
    dialog.value.focus()
    try {
      localStorage.setItem(shownKey, 'true')
    } catch {
      // Browsers with storage disabled cannot persist the visit.
    }
  }
})

function optOut() {
  try {
    localStorage.setItem(storageKey, 'true')
  } catch {
    // Code entry remains available without persistent storage.
  }
  dialog.value?.close()
}
</script>

<style scoped>
:global(html:has(.download-panel[open])) { overflow: hidden; }
.download-panel {
  outline: none;
  margin: auto;
  padding: 0;
  width: min(568px, 100% - 20px);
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
.download-panel::backdrop { background: #061d19a8; backdrop-filter: blur(6px); }
.preview {
  height: clamp(106px, 31dvh, 260px);
  overflow: hidden;
  background: repeating-radial-gradient(circle at 50% 100%, transparent 0 38px, #ffffff70 39px 40px),
    linear-gradient(125deg, #72dcb1, #fff0ac);
}
.preview img {
  box-sizing: border-box;
  width: min(62%, 282px);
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
h2 { margin: 24px 12px 10px; font: bold clamp(27px, 8vw, 42px)/1.15 Georgia, serif; letter-spacing: -.03em; }
p { margin: auto; width: min(390px, 100% - 32px); color: #58665f; font-size: 17px; line-height: 1.5; }
.download-panel :deep(.app-download-links) { justify-content: center; margin: 22px 14px 8px; }
.download-panel :deep(.app-download-link) { flex: 1 1 0; max-width: 212px; min-width: 0; min-height: 62px; padding-inline: 4px; text-align: left; }
.skip { gap: 12px; min-height: 48px; margin-top: 4px; font-size: 15px; font-weight: 600; color: #175846; }
.never { display: flex; margin: 0 auto 10px; min-height: 44px; color: #54645f; font-size: 14px; }
.never:hover, .skip:hover { text-decoration: underline; }
@media (max-width: 410px) {
  p { font-size: 15px; }
  .download-panel :deep(.app-download-link) { gap: 5px; }
  .download-panel :deep(.app-download-link strong) { font-size: clamp(13px, 4.2vw, 16px); }
}
@media (max-height: 650px) {
  .preview { height: 20dvh; }
  h2 { margin-top: 14px; }
  .download-panel :deep(.app-download-links) { margin-block: 12px 0; }
}
@media (prefers-reduced-motion: no-preference) {
  .download-panel[open] { animation: reveal 200ms ease-out; }
  @keyframes reveal { from { opacity: 0; transform: translateY(10px); } }
}
</style>
