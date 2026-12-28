<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useI18n } from '@/i18n'
import { selectedDevice } from '@/composables/selectedDevice'
import { useUserStore } from '@/store/user'
import { findByImage, visualStatus, type VisualMatch } from '@/api/visual'
import VisualMatches from '@/components/storefront/VisualMatches.vue'

const { locale } = useI18n()
const user = useUserStore()
const zh = computed(() => locale.value.startsWith('zh'))
const device = computed(() => selectedDevice.value?.id ?? user.userInfo?.device?.id ?? 0)
const available = ref(false), ready = ref(false), busy = ref(false)
const modal = ref<HTMLDialogElement>(), input = ref<HTMLInputElement>(), canvas = ref<HTMLCanvasElement>()
const hits = ref<HTMLElement>()
const results = ref<VisualMatch[]>(), error = ref('')
const zoom = ref(1), display = ref(''), style = ref('')
const styles = [
  ['business', '商务', 'Business'], ['outdoor', '户外', 'Outdoor'], ['sport', '运动', 'Sport'],
  ['retro', '复古', 'Retro'], ['minimal', '极简', 'Minimal'], ['classic', '经典', 'Classic'],
  ['tech', '科技', 'Tech'], ['illustrated', '插画', 'Illustrated'], ['decorative', '装饰', 'Decorative'],
  ['photographic', '摄影', 'Photographic']
]
const statusRequest = new AbortController()
let request: AbortController | undefined
let image: HTMLImageElement | undefined
let imageVersion = 0
let cx = 0, cy = 0
let drag: { id: number; x: number; y: number } | undefined

onMounted(async () => {
  try { available.value = (await visualStatus(statusRequest.signal)).upload }
  catch { /* Regular text search remains available without a model. */ }
})
onBeforeUnmount(() => { statusRequest.abort(); reset() })

function clearResults() {
  request?.abort()
  results.value = undefined
  busy.value = false
  error.value = ''
}
function reset() {
  clearResults()
  imageVersion++
  image = undefined
  drag = undefined
  ready.value = false
  zoom.value = 1
  if (canvas.value) canvas.value.getContext('2d')?.clearRect(0, 0, 640, 640)
  if (input.value) input.value.value = ''
}
function close() {
  reset()
  display.value = style.value = ''
}
function cropSize() {
  return image ? Math.min(image.naturalWidth, image.naturalHeight) / zoom.value : 0
}
function draw() {
  const ctx = canvas.value?.getContext('2d')
  if (!ctx || !image) return
  clearResults()
  const size = cropSize(), half = size / 2
  cx = Math.max(half, Math.min(cx, image.naturalWidth - half))
  cy = Math.max(half, Math.min(cy, image.naturalHeight - half))
  ctx.fillStyle = 'black'
  ctx.fillRect(0, 0, 640, 640)
  ctx.imageSmoothingQuality = 'high'
  ctx.save()
  ctx.beginPath()
  ctx.arc(320, 320, 320, 0, Math.PI * 2)
  ctx.clip()
  ctx.drawImage(image, cx - half, cy - half, size, size, 0, 0, 640, 640)
  ctx.restore()
}
function center() {
  if (!image) return
  zoom.value = 1
  cx = image.naturalWidth / 2
  cy = image.naturalHeight / 2
  draw()
}
async function choose(file?: File) {
  if (!file) return
  reset()
  const version = imageVersion
  const warning = zh.value ? '请选择不超过 4 MB 的 PNG 或 JPEG，宽高为 64–4096 像素。' :
    'Choose a PNG or JPEG up to 4 MB, 64–4096 pixels on each side.'
  if (!['image/png', 'image/jpeg'].includes(file.type) || file.size > 4 * 1024 * 1024) {
    error.value = warning
    return
  }
  const url = URL.createObjectURL(file)
  try {
    const next = new Image()
    next.src = url
    await next.decode()
    if (version !== imageVersion) return
    const { naturalWidth: w, naturalHeight: h } = next
    if (Math.min(w, h) < 64 || Math.max(w, h) > 4096) throw Error()
    image = next
    ready.value = true
    await nextTick()
    if (version === imageVersion) center()
  } catch {
    if (version === imageVersion) error.value = warning
  } finally {
    URL.revokeObjectURL(url)
  }
}
function start(event: PointerEvent) {
  if (!event.isPrimary) return
  canvas.value?.setPointerCapture(event.pointerId)
  drag = { id: event.pointerId, x: event.clientX, y: event.clientY }
}
function move(event: PointerEvent) {
  if (!drag || event.pointerId !== drag.id || !canvas.value) return
  const scale = cropSize() / canvas.value.clientWidth
  cx -= (event.clientX - drag.x) * scale
  cy -= (event.clientY - drag.y) * scale
  drag.x = event.clientX
  drag.y = event.clientY
  draw()
}
function nudge(event: KeyboardEvent) {
  const step = cropSize() / 30
  switch (event.key) {
    case 'ArrowLeft': cx += step; break
    case 'ArrowRight': cx -= step; break
    case 'ArrowUp': cy += step; break
    case 'ArrowDown': cy -= step; break
    default: return
  }
  event.preventDefault()
  draw()
}
watch(zoom, draw)
watch([display, style, device], () => { if (ready.value) clearResults() })
async function search() {
  if (busy.value || !ready.value || !canvas.value) return
  clearResults()
  const current = request = new AbortController()
  busy.value = true
  try {
    const preview = canvas.value
    const blob = await new Promise<Blob | null>(resolve => preview.toBlob(resolve, 'image/jpeg', .95))
    if (!blob) throw Error()
    if (current.signal.aborted) return
    const matches = await findByImage(blob, device.value, display.value, style.value, current.signal)
    if (current.signal.aborted) return
    results.value = matches
    await nextTick()
    const heading = modal.value?.querySelector('header')
    if (!current.signal.aborted && window.innerWidth <= 650 && heading && modal.value && hits.value) {
      const space = hits.value.getBoundingClientRect().top - heading.getBoundingClientRect().bottom
      modal.value.scrollBy({ top: space - 12 })
    }
  } catch {
    if (!current.signal.aborted) error.value = zh.value ? '暂时无法匹配，请检查图片并重试。' :
      'Could not find matches. Check the image and try again.'
  } finally {
    if (!current.signal.aborted) busy.value = false
  }
}
</script>

<template>
  <button v-if="available" class="image-trigger" type="button" aria-haspopup="dialog" @click="modal?.showModal()">
    <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
      <path d="M3 7h4l2-3h6l2 3h4a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1Z" />
      <circle cx="12" cy="13" r="4" />
    </svg>
    {{ zh ? '以图搜表盘' : 'Search by image' }}
  </button>
  <dialog ref="modal" class="image-dialog" aria-labelledby="image-heading" @close="close">
    <header>
      <h2 id="image-heading">{{ zh ? '以图搜表盘' : 'Search by image' }}</h2>
      <button type="button" class="exit" :aria-label="zh ? '关闭' : 'Close'" @click="modal?.close()">×</button>
    </header>
    <div class="image-tools" @dragover.prevent @drop.prevent="choose($event.dataTransfer?.files[0])">
      <input ref="input" type="file" hidden accept="image/png,image/jpeg" @change="choose(input?.files?.[0])" />
      <button v-if="!ready" type="button" class="choose" @click="input?.click()">
        <span aria-hidden="true">＋</span>
        <strong>{{ zh ? '选择或拖入表盘图片' : 'Select or drop a watch face' }}</strong>
        <small>PNG / JPEG · ≤ 4 MB</small>
      </button>
      <div v-else class="preview">
        <canvas ref="canvas" width="640" height="640" tabindex="0" :aria-label="zh ? '用方向键调整表盘位置' : 'Use arrow keys to reposition the dial'"
          @pointerdown="start" @pointermove="move" @lostpointercapture="drag = undefined" @keydown="nudge" />
        <label>{{ zh ? '缩放' : 'Zoom' }} <input v-model.number="zoom" type="range" min="1" max="6" step=".05" /></label>
        <button type="button" @click="center">{{ zh ? '重置' : 'Reset' }}</button>
        <button type="button" @click="input?.click()">{{ zh ? '换图' : 'Replace' }}</button>
      </div>
      <div class="controls">
        <strong>{{ zh ? '让表盘填满圆框' : 'Fill the circle with the dial' }}</strong>
        <p>{{ zh ? '建议拍摄亮屏表盘，避开反光。拖动、缩放以对齐圆框。点击搜索后仅发送圆框内的图像，搜索服务不保存图片。' :
          'Use a photo with the display awake and free of glare. Drag and zoom to align the dial. Only the circular crop is sent when you search. The search service does not save it.' }}</p>
        <div class="filters">
          <select v-model="display" :aria-label="zh ? '时间类型' : 'Display'">
            <option value="">{{ zh ? '全部类型' : 'All displays' }}</option>
            <option value="digital">{{ zh ? '数字' : 'Digital' }}</option>
            <option value="analog">{{ zh ? '指针' : 'Analog' }}</option>
            <option value="hybrid">{{ zh ? '混合' : 'Hybrid' }}</option>
          </select>
          <select v-model="style" :aria-label="zh ? '风格' : 'Style'">
            <option value="">{{ zh ? '全部风格' : 'All styles' }}</option>
            <option v-for="item in styles" :key="item[0]" :value="item[0]">{{ item[zh ? 1 : 2] }}</option>
          </select>
        </div>
        <button type="button" class="find" :disabled="busy || !ready" @click="search">
          {{ busy ? (zh ? '正在匹配…' : 'Searching…') : (zh ? '搜索相似表盘' : 'Find similar faces') }}
        </button>
        <p v-if="error" role="alert">{{ error }}</p>
      </div>
    </div>
    <div v-if="results" ref="hits" class="hits">
      <div class="hits-heading">
        <h3 role="status">{{ results.length ? (zh ? '相似表盘' : 'Closest matches') :
          (zh ? '没有匹配结果，试试放宽筛选条件。' : 'No matches. Try fewer filters.') }}</h3>
        <button type="button" @click="modal?.scrollTo({ top: 0 })">{{ zh ? '调整图片' : 'Adjust image' }}</button>
      </div>
      <VisualMatches :matches="results" @open="modal?.close()" />
    </div>
  </dialog>
</template>

<style scoped>
.image-trigger, .find { display: inline-flex; align-items: center; justify-content: center; gap: 8px; padding: 0 16px; min-height: 44px; font-size: .94rem; font-weight: 750; border-radius: 8px; color: white; background: var(--color-brand); cursor: pointer; border: 0; }
.image-trigger:hover, .find:hover { background: var(--color-brand-strong); }
.image-dialog { margin: auto; box-sizing: border-box; padding: 0 28px 26px; width: min(880px, 94vw); max-height: 90dvh; border-radius: 20px; border: 1px solid var(--color-line); color: var(--color-ink); overscroll-behavior: contain; }
.image-dialog::backdrop { background: #102422a8; }
.image-dialog header { display: flex; align-items: center; justify-content: space-between; position: sticky; top: 0; background: white; padding: 16px 0; z-index: 1; }
.image-dialog h2 { font-size: 1.55rem; margin: 0; }
.exit, .preview button { background: transparent; border: 0; cursor: pointer; font-weight: 700; color: var(--color-brand-strong); min-height: 36px; }
.exit { font-size: 26px; width: 40px; }
.image-tools { display: grid; grid-template-columns: minmax(235px, 2fr) 3fr; align-items: center; gap: 28px; }
.choose, .preview { color: var(--color-brand-strong); border-radius: 16px; text-align: center; background: #f1f7f5; min-height: 235px; padding: 16px; }
.choose { display: grid; align-content: center; gap: 6px; border: 1px dashed #72a6a0; cursor: pointer; }
.choose span { font-size: 2rem; }
.preview canvas { margin: auto; display: block; width: min(190px, 100%); aspect-ratio: 1; border-radius: 50%; cursor: grab; touch-action: none; }
.preview canvas:active { cursor: grabbing; }
.preview label { display: flex; justify-content: center; align-items: center; gap: 8px; font-size: .85rem; margin-top: 12px; }
.preview input { accent-color: var(--color-brand); width: 65%; }
.preview button { padding: 2px 12px; }
.controls { min-width: 0; }
.controls strong { font-size: 1.15rem; }
.controls p { font-size: .92rem; line-height: 1.5; color: #526561; margin: 8px 0 16px; }
.controls p[role="alert"] { color: #ad3124; }
.filters { display: flex; gap: 8px; }
.filters select { width: 50%; min-width: 0; padding: 9px 10px; border: 1px solid var(--color-line); background: white; font: inherit; border-radius: 8px; }
.find { width: 100%; margin-top: 12px; }
.find:disabled { opacity: .54; cursor: default; }
.hits { margin-top: 20px; }
.hits-heading { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin-bottom: 14px; }
.hits h3 { font-size: 1.15rem; margin: 0; }
.hits-heading button { display: none; border: 0; background: transparent; color: var(--color-brand-strong); font-weight: 700; }
@media(max-width: 650px) {
  .hits-heading button { display: block; white-space: nowrap; min-height: 36px; }
  .image-dialog { padding: 0 16px 16px; }
  .image-tools { grid-template-columns: 1fr; gap: 14px; }
  .choose, .preview { min-height: 148px; padding: 10px; }
  .preview canvas { width: 145px; }
  .controls p { margin: 6px 0 10px; }
  .image-dialog header { padding: 10px 0; }
}
</style>
