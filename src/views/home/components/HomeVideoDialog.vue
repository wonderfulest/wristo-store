<template>
  <div class="home-video-entry">
    <button type="button" aria-haspopup="dialog" @click="visible = true">
      <span aria-hidden="true">▶</span> {{ t('homeVideo.watch') }}
    </button>
  </div>
  <WristoDialog
    v-model="visible"
    class="home-video-dialog"
    :title="t('homeVideo.title')"
    width="min(960px, calc(100vw - 32px))"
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
        <a href="https://www.youtube.com/watch?v=9u_Xz9LCf1c" target="_blank" rel="noopener noreferrer">
          {{ t('homeVideo.youtube') }} ↗
        </a>
      </div>
    </template>
  </WristoDialog>
</template>

<script setup lang="ts">
import WristoDialog from "@/components/overlay/WristoDialog.vue"
import { ref } from 'vue'
import { useI18n } from '@/i18n'

const { t } = useI18n()
const visible = ref(false)
</script>

<style scoped>
.home-video-entry { display: flex; justify-content: flex-end; min-width: 0; }
.home-video-entry button { display: inline-flex; align-items: center; gap: 8px; min-height: 44px; padding: 8px 0 8px 8px; border: 0; border-radius: 6px; background: transparent; color: #294c3b; font: inherit; font-size: 14px; font-weight: 600; cursor: pointer; }
.home-video-entry button:hover { text-decoration: underline; text-underline-offset: 4px; }
.home-video-entry button:focus-visible { outline: 2px solid #294c3b; outline-offset: 3px; }
.home-video-player { display: block; width: 100%; height: auto; aspect-ratio: 16 / 9; border: 0; border-radius: 12px; background: #111; }
.home-video-actions { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 8px 20px; text-align: left; }
.home-video-actions a { color: #294c3b; font-size: 14px; text-underline-offset: 3px; }
</style>
