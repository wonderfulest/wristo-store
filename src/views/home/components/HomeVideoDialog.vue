<template>
  <div class="home-video-entry">
    <button type="button" aria-haspopup="dialog" @click="visible = true">
      <span aria-hidden="true">▶</span> {{ t('homeVideo.watch') }}
    </button>
  </div>
  <el-dialog
    v-model="visible"
    class="home-video-dialog"
    :title="t('homeVideo.title')"
    width="min(900px, calc(100vw - 32px))"
    align-center
    append-to-body
    destroy-on-close
  >
    <iframe
      v-if="visible"
      class="home-video-player"
      width="560"
      height="315"
      src="https://www.youtube.com/embed/9u_Xz9LCf1c?si=DuL8AV2o4nRmqfiV"
      :title="t('homeVideo.title')"
      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
      referrerpolicy="strict-origin-when-cross-origin"
      allowfullscreen
    />
    <template #footer>
      <div class="home-video-actions">
        <el-checkbox v-model="neverOpen" @change="savePreference">
          {{ t('homeVideo.neverOpen') }}
        </el-checkbox>
        <a href="https://www.youtube.com/watch?v=9u_Xz9LCf1c" target="_blank" rel="noopener noreferrer">
          {{ t('homeVideo.youtube') }} ↗
        </a>
      </div>
      <p v-if="storageError" class="home-video-error" role="status">{{ t('homeVideo.storageError') }}</p>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useI18n } from '@/i18n'

const { t } = useI18n()
const preferenceKey = 'wristo:home-video:disabled'
const visible = ref(false)
const neverOpen = ref(false)
const storageError = ref(false)

function savePreference() {
  try {
    if (neverOpen.value) localStorage.setItem(preferenceKey, '1')
    else localStorage.removeItem(preferenceKey)
    storageError.value = false
  } catch {
    storageError.value = true
  }
}

onMounted(() => {
  try {
    neverOpen.value = localStorage.getItem(preferenceKey) === '1'
  } catch {
    // An unavailable preference must not prevent opening or watching the video.
  }
  visible.value = !neverOpen.value
})
</script>

<style scoped>
.home-video-entry { display: flex; justify-content: flex-end; min-width: 0; }
.home-video-entry button { display: inline-flex; align-items: center; gap: 8px; min-height: 44px; padding: 8px 0 8px 8px; border: 0; border-radius: 6px; background: transparent; color: #294c3b; font: inherit; font-size: 14px; font-weight: 600; cursor: pointer; }
.home-video-entry button:hover { text-decoration: underline; text-underline-offset: 4px; }
.home-video-entry button:focus-visible { outline: 2px solid #294c3b; outline-offset: 3px; }
.home-video-player { display: block; width: 100%; height: auto; aspect-ratio: 16 / 9; border: 0; border-radius: 12px; background: #111; }
.home-video-actions { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 8px 20px; text-align: left; }
.home-video-actions a { color: #294c3b; font-size: 14px; text-underline-offset: 3px; }
.home-video-actions :deep(.el-checkbox) { height: auto; min-height: 32px; white-space: normal; }
.home-video-actions :deep(.el-checkbox__label) { white-space: normal; }
.home-video-error { text-align: left; color: #a33b26; font-size: 14px; margin: 8px 0 0; }
</style>

<style>
.el-dialog.home-video-dialog { padding: 20px; border-radius: 20px; max-height: calc(100dvh - 32px); overflow-y: auto; background: #f7f8f5; }
.home-video-dialog .el-dialog__header { padding-bottom: 16px; }
.home-video-dialog .el-dialog__footer { padding-top: 16px; }
@media (max-width: 600px) { .el-dialog.home-video-dialog { padding: 16px; } }
</style>
