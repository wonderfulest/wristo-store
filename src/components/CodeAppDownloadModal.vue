<template>
  <button type="button" class="download-link" @click="visible = true">{{ t('appDownload.footerTitle') }}</button>
  <WristoDialog sheet
    v-model="visible"
    :title="t('appDownload.footerTitle')"
    width="min(520px, calc(100vw - 32px))"
    class="code-app-download-dialog"
  >
    <div class="download-content">
      <img class="download-logo" src="https://cdn.wristo.io/brands/wristo-logo/svg/wristo-logo-horizontal.svg" alt="Wristo" width="120" />
      <p>{{ t('appDownload.codeDescription') }}</p>
      <div v-loading="loading" class="download-actions">
        <AppDownloadLinks />
        <p v-if="!loading && !downloads.hasLinks" role="status">{{ t('appDownload.unavailable') }}</p>
      </div>
      <button type="button" class="continue-web" @click="visible = false">{{ t('appDownload.continueWeb') }}</button>
    </div>
  </WristoDialog>
</template>

<script setup lang="ts">
import WristoDialog from "@/components/overlay/WristoDialog.vue"
import { onMounted, ref } from 'vue'
import { vLoading } from 'element-plus'
import AppDownloadLinks from '@/components/AppDownloadLinks.vue'
import { useCompanionAppsStore } from '@/store/companionApps'
import { useI18n } from '@/i18n'

const { t } = useI18n()
const downloads = useCompanionAppsStore()
const visible = ref(false)
const loading = ref(true)
onMounted(async () => {
  await downloads.load()
  loading.value = false
})
</script>

<style scoped>
.download-link { display:block; margin:14px auto 0; min-height:44px; border:0; background:none; color:#24624c; cursor:pointer; text-decoration:underline; }
.download-content { text-align: center; padding: 12px 8px 4px; }
.download-logo { display: block; margin: 0 auto 24px; }
.download-content p { color: #5e706d; font-size: 15px; line-height: 1.7; margin: 0 0 24px; }
.download-actions { min-height: 60px; }
.download-actions :deep(.app-download-links) { justify-content: center; }
.continue-web { display: block; width: 100%; min-height: 48px; margin-top: 24px; border: 1px solid #cbdcd7; border-radius: 12px; background: #fff; color: var(--dialog-primary); font: inherit; font-weight: 600; cursor: pointer; }
.continue-web:hover { background: #f1f7f4; }
.continue-web:focus-visible { outline: 3px solid var(--dialog-primary); outline-offset: 3px; }
</style>
