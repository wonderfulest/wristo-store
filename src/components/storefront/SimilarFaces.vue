<script setup lang="ts">
import { ref, watch } from 'vue'
import { useI18n } from '@/i18n'
import { selectedDevice } from '@/composables/selectedDevice'
import { useUserStore } from '@/store/user'
import { similarFaces, type VisualMatch } from '@/api/visual'
import VisualMatches from './VisualMatches.vue'

const props = defineProps<{ appId: number }>()
const { locale } = useI18n()
const user = useUserStore()
const matches = ref<VisualMatch[]>([])
watch([() => props.appId, () => selectedDevice.value?.id ?? user.userInfo?.device?.id ?? 0], async ([id, device], _, cleanup) => {
  const request = new AbortController()
  cleanup(() => request.abort())
  matches.value = []
  try {
    const response = await similarFaces(id, device, request.signal)
    if (!request.signal.aborted) matches.value = response
  } catch { /* Keep the product detail usable if the optional index is offline. */ }
}, { immediate: true })
</script>

<template>
  <section v-if="matches.length" class="similar-faces" aria-labelledby="similar-title">
    <h2 id="similar-title">{{ locale.startsWith('zh') ? '相似表盘' : 'Similar watch faces' }}</h2>
    <VisualMatches :matches="matches" />
  </section>
</template>

<style scoped>
.similar-faces { width: min(100%, 980px); margin: 32px auto; padding: 0 12px; }
.similar-faces h2 { font-size: clamp(1.5rem, 6vw, 2.2rem); color: var(--color-ink); margin: 0 0 16px; }
</style>
