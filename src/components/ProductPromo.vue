<template>
  <button v-if="available" class="promo-play" type="button" @click="open">
    <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="M3 1v14l12-7z" /></svg>
    {{ label }}
  </button>
  <Teleport to="body">
    <dialog ref="dialog" class="promo-dialog" :aria-label="label" @click.self="close" @close="playing = false">
      <video v-if="playing" :src="videoUrl" autoplay muted controls playsinline
        @ended="close" @error="failed" />
      <button type="button" class="promo-close" :aria-label="zh ? '关闭' : 'Close'" autofocus @click="close">×</button>
    </dialog>
  </Teleport>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'

// Parent keys this component by app ID so each visit gets a single autoplay attempt.
const props = defineProps<{ appId: number | string; designId: string; zh: boolean }>()
const label = computed(() => props.zh ? '播放宣传片' : 'Play video')
const videoUrl = computed(() => `https://cdn.wristo.io/design-promo/${encodeURIComponent(props.designId)}.mp4`)
const endpoint = 'https://api.wristo.io/api/public/products/app/' + encodeURIComponent(props.appId) + '/promo-video'
const dialog = ref<HTMLDialogElement>()
const available = ref(false)
const playing = ref(false)
const controller = new AbortController()

function open() {
  if (!dialog.value?.showModal || dialog.value.open) return
  dialog.value.showModal()
  playing.value = true
}
function close() {
  playing.value = false
  dialog.value?.close()
}
function failed() {
  close()
  available.value = false
}

onMounted(async () => {
  const start = performance.now()
  try {
    const response = await fetch(endpoint, { signal: controller.signal })
    if (!response.ok) return
    const result = await response.json()
    if (controller.signal.aborted || result.code !== 0 || result.data?.available !== true || !dialog.value?.showModal) return
    available.value = true
    if (!document.hidden && performance.now() - start < 5000 && window.scrollY < 160 &&
        !document.querySelector('dialog[open], [role="dialog"][aria-modal="true"]')) open()
  } catch {
    // Optional media should never block product details.
  }
})
onBeforeUnmount(() => {
  controller.abort()
  close()
})
</script>

<style scoped>
.promo-play, .promo-close {
  display: inline-flex; align-items: center; justify-content: center; gap: 8px;
  border: 1px solid #ffffff40; color: white; background: #10151de6; cursor: pointer;
  height: 44px; border-radius: 24px; padding: 0 17px; font: 600 14px/1 system-ui;
}
.promo-play { position: absolute; top: 16px; left: 16px; z-index: 2; box-shadow: 0 3px 12px #0002; }
.promo-dialog {
  position: fixed; inset: 0; margin: auto; border: 0; padding: 0; border-radius: 18px;
  background: #080808; width: fit-content; max-width: 96vw; max-height: 94dvh; overflow: hidden;
}
.promo-dialog::backdrop { background: #060a11de; }
.promo-dialog video { display: block; max-width: 96vw; max-height: 94dvh; object-fit: contain; }
.promo-close { position: absolute; right: 12px; top: 12px; width: 44px; padding: 0; font-size: 26px; }
:global(body:has(.promo-dialog[open])) { overflow: hidden; }
</style>
