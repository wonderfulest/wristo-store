<script setup lang="ts">
import WristoDialog from '@/components/overlay/WristoDialog.vue'
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from '@/i18n'
import GarminInstallationSteps from '@/components/GarminInstallationSteps.vue'
import {
  GARMIN_INSTALL_REQUEST_EVENT,
  isAllowedGarminStoreUrl,
  type GarminStoreBridgeParams,
} from '@/utils/garminStore'

const { t } = useI18n()
const router = useRouter()
const request = ref<GarminStoreBridgeParams | null>(null)

const handleRequest = (event: Event) => {
  const detail = (event as CustomEvent<GarminStoreBridgeParams>).detail
  if (!detail || !isAllowedGarminStoreUrl(detail.url)) return
  request.value = detail
}

const close = () => {
  request.value = null
}

const continueInstall = () => {
  const url = request.value?.url
  if (!url || !isAllowedGarminStoreUrl(url)) return
  window.open(url, '_blank', 'noopener,noreferrer')
}

const finishInstall = () => {
  close()
  router.push('/activate')
}

const openHelp = () => {
  close()
  router.push('/support/install-sync')
}

onMounted(() => window.addEventListener(GARMIN_INSTALL_REQUEST_EVENT, handleRequest))
onBeforeUnmount(() => window.removeEventListener(GARMIN_INSTALL_REQUEST_EVENT, handleRequest))
</script>

<template>
  <WristoDialog sheet :model-value="!!request" :title="t('installationSteps.title')"
    width="520px" class="install-dialog" @update:model-value="close">
    <GarminInstallationSteps compact show-open-action @open="continueInstall"
      @installed="finishInstall" @trouble="openHelp" />
  </WristoDialog>
</template>
