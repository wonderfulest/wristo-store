<template>
  <button class="palette-launch" type="button" aria-haspopup="dialog" @click="open">
    <span class="swatches" aria-hidden="true">
      <span v-for="(hex,index) in colors.length ? colors.slice(0,5) : ['225DE4','12AD98','FFB638','FF6767']"
        :key="index" :style="{ backgroundColor: '#' + hex }"></span>
    </span>
    {{ tr('自定义表盘配色','Customize colors') }}
    <span aria-hidden="true">›</span>
  </button>
  <Teleport to="body">
    <dialog ref="dialog" class="palette-dialog" :aria-label="tr('表盘配色','Watch face colors')" @close="restore">
      <p v-if="busy" role="status">{{ tr('正在读取颜色…','Loading colors…') }}</p>
      <div v-show="!busy" class="layout">
        <section>
          <header><strong>{{ title }}</strong><small>#{{ appId }}</small></header>
          <canvas v-show="matched" ref="canvas" width="454" height="454"></canvas>
          <img v-if="!matched && image" :src="image" :alt="title" />
          <footer>
            <small>{{ exact ? tr('仅预览可调颜色','Adjustable colors only') : matched ? tr('配色效果仅供参考','Approximate preview') : tr('仅预览色块，原图不变','Swatches only. Image unchanged.') }}</small>
            <button v-if="matched" class="compare" @pointerdown="compare" @lostpointercapture="restore"
              @pointerup="restore" @pointercancel="restore" @keydown.space.prevent="paint?.(initial)"
              @keydown.enter.prevent="paint?.(initial)" @keyup="restore" @blur="restore"
            >{{ tr('按住对比原色','Hold to compare') }}</button>
          </footer>
          <PaletteAppDownload :zh="zh" />
        </section>
        <article v-if="colors.length">
          <header><strong>{{ tr('表盘配色','Watch face colors') }}</strong></header>
          <h3>{{ tr('配色方案','Presets') }}
            <button @click="set(randomColors(colors.length))">{{ tr('随机','Random') }}</button>
            <button @click="set(initial)">{{ tr('恢复原色','Reset') }}</button>
          </h3>
          <div class="presets">
            <button v-for="preset in presets" :key="preset.en"
              :aria-pressed="colors.every((c,i) => c === preset.tones[i % preset.tones.length])"
              @click="set(colors.map((_,i) => preset.tones[i % preset.tones.length]))">
              <span><i v-for="tone in preset.tones" :key="tone" :style="{background:'#'+tone}"></i></span>
              {{ tr(preset.cn,preset.en) }}
            </button>
          </div>
          <h3>{{ tr('调整颜色','Adjust colors') }}
            <button v-if="manual" :disabled="colors.length===1" @click="set(colors.slice(0,-1))">−</button>
            <small>{{ colors.length }} {{ tr('项','colors') }}</small>
            <button v-if="manual" :disabled="colors.length>=128" @click="set([...colors,'FFFFFF'])">+</button>
          </h3>
          <p v-if="!fromBuild">{{ manual ? tr('手动模式，请按手表设置增减颜色项。','Manual mode. Match the color count on your watch.') : tr('请核对手表上的颜色顺序和数量。','Check the color order and count on your watch.') }}</p>
          <div class="slots">
            <button v-for="(color,i) in colors" :key="i" :aria-pressed="selected===i"
              :aria-label="tr('颜色 ','Color ')+(i+1)+' #'+color" @click="selectSlot(i)">
              <i :style="{background:'#'+color}"></i>{{ i+1 }}
            </button>
          </div>
          <h3><label for="palette-hex">{{ tr('颜色 ','Color ') }}{{ selected+1 }}</label>
            <span class="field">
              <input type="color" :aria-label="tr('选择颜色','Pick color')" :value="'#'+colors[selected]" @input="edit(selected,$event)" />
              #<input id="palette-hex" :value="hex" maxlength="7" spellcheck="false" :aria-invalid="invalid" @input="inputHex" />
            </span>
          </h3>
          <p v-if="invalid" role="alert">{{ tr('请输入 6 位十六进制颜色值','Enter six HEX digits') }}</p>
          <div class="choices">
            <button v-for="tone in choices" :key="tone" :aria-label="'#'+tone" :aria-pressed="colors[selected]===tone" :style="{background:'#'+tone}" @click="choose(tone)"></button>
          </div>
          <details ref="advanced">
            <summary>{{ tr('导入配色代码','Import color code') }}</summary>
            <textarea v-model="draft" aria-label="Color Code" spellcheck="false" @input="message=''"></textarea>
            <button :disabled="!parsed" @click="parsed && set(parsed)">{{ tr('应用','Apply') }}</button>
            <small v-if="!parsed">{{ tr('所需十六进制位数 ','Required HEX digits · ') + colors.length*6 }}</small>
          </details>
          <div class="instructions">
            <b>{{ tr('网页配色如何应用到手表？','Apply colors to your Garmin') }}</b>
            <ol>
              <li>{{ tr('点击「复制配色代码」。如使用电脑，请将完整代码传到手机。','Copy the color code. If using a computer, send the full code to your phone.') }}</li>
              <li>{{ tr('手机打开 Connect IQ Store → 我的设备 → 表盘 → ','On your phone, open Connect IQ Store → My Device → Watch Faces → ') }}<b>{{ title || '#' + appId }}</b>{{ tr(' → 设置。',' → Settings.') }}</li>
              <li>{{ tr('粘贴到 Color Code，点击「保存」，等待手表同步。','Paste into Color Code, tap Save and wait for your watch to sync.') }}</li>
            </ol>
            <button class="guide-toggle" :aria-expanded="showGuide" aria-controls="palette-guide" @click="showGuide = !showGuide">
              {{ tr('如何恢复原色？找不到 Color Code？','Restoring colors or missing Color Code?') }}
              <span aria-hidden="true">{{ showGuide ? '−' : '+' }}</span>
            </button>
            <div v-show="showGuide" id="palette-guide">
              <p>{{ tr('要恢复手表原有的配色设置，请清空 Color Code 并保存。网页上的「恢复原色」只重置预览。','To use your previous watch settings, clear Color Code and save. Reset on this page only changes the preview.') }}</p>
              <p>{{ tr('找不到 Color Code？请检查表盘更新。只有设置中包含此项的版本支持代码配色。','Missing Color Code? Check for a watch face update. Only versions with this field support color codes.') }}</p>
            </div>
          </div>
          <div class="dock">
            <p v-if="message" role="status">{{ message }}</p>
            <button class="copy" :disabled="invalid || !parsed" @click="copy">{{ tr('复制配色代码','Copy color code') }}</button>
          </div>
        </article>
      </div>
      <button class="close" @click="dialog?.close()" :aria-label="tr('关闭','Close')">×</button>
    </dialog>
  </Teleport>
</template>
<script setup lang="ts">
import { computed, ref, onBeforeUnmount } from 'vue'
import { masks, parseCode, randomColors } from '@/utils/facePalette'
import PaletteAppDownload from './PaletteAppDownload.vue'
import { compilePreview, type PaletteResponse } from '@/utils/palettePreview'
import http from '@/config/axios'

const props = defineProps<{ title?: string; appId: number|string; image: string; canvasImage?: string; zh: boolean }>()
const tr = (cn:string,en:string) => props.zh ? cn : en
const dialog = ref<HTMLDialogElement>()
const canvas = ref<HTMLCanvasElement>()
const colors = ref<string[]>([])
const draft = ref(''), message = ref('')
const busy = ref(false), matched = ref(0), manual = ref(false), fromBuild = ref(false)
const parsed = computed(() => parseCode(draft.value.trim(),colors.value.length))
const presets = [
  { cn:'冰川', en:'Glacier', tones:['B7E9FF','408BFF','80FFF1','EBFAFF','65CEFF','589AFF'] },
  { cn:'日落', en:'Sunset', tones:['FFE1B4','FF504E','FFB679','FF9247','FFDB76','FF6488'] },
  { cn:'极光', en:'Aurora', tones:['92FFD3','BB8FFF','52EEFF','96FF72','F4FF8E','FF80BE'] }
]
const choices = 'FFFFFF CAD4E2 242931 FF5158 FF8C36 FFD25A 91E75D 57FFB1 00E3FF 408BFF 9466FF FF80BE'.split(' ')
const selected = ref(0)
const hex = ref('')
const invalid = computed(() => !/^[0-9A-F]{6}$/.test(hex.value))
const advanced = ref<HTMLDetailsElement>()
function selectSlot(i:number) {
  selected.value = i
  hex.value = colors.value[i]
}
function choose(tone:string) {
  const next = colors.value.slice()
  next[selected.value] = tone
  set(next)
}
function inputHex(event:Event) {
  hex.value = (event.target as HTMLInputElement).value.replace(/^#/, '').toUpperCase()
  if (!invalid.value) choose(hex.value)
}
const exact = ref(false)
let comparing = false
function compare(event:PointerEvent) {
  (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId)
  comparing = true
  paint?.(initial)
}
function restore() { comparing = false; paint?.(colors.value) }
let generation = 0
onBeforeUnmount(() => { generation++ })
let initial: string[] = []
let paint: ((values:string[])=>void) | undefined
function set(values:string[]) {
  colors.value = values.slice()
  selectSlot(Math.min(selected.value,values.length-1))
  draft.value = values.join('')
  message.value = ''
  paint?.(values)
}
function edit(i:number,event:Event) {
  const next = colors.value.slice()
  next[i] = (event.target as HTMLInputElement).value.slice(1).toUpperCase()
  set(next)
}
const showGuide = ref(false)
async function copy() {
  if (!parsed.value) return
  set(parsed.value)
  try {
    await navigator.clipboard.writeText(draft.value)
    message.value = tr('代码已复制，请在 Connect IQ Store 中粘贴并保存。','Copied. Paste and save in Connect IQ Store.')
  } catch {
    if (advanced.value) advanced.value.open = true
    dialog.value?.querySelector('textarea')?.select()
    message.value = tr('请手动复制','Select and copy manually')
  }
}
async function loadPalette(withPreview = true): Promise<PaletteResponse> {
  // Public pixels depend on appId only. Avoid forwarding cookies or login headers.
  if (withPreview && ['www.wristo.io', 'wristo.io'].includes(location.hostname)) {
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 15000)
    try {
      const response = await fetch(
        'https://api.wristo.io/api/public/products/app/' + encodeURIComponent(props.appId) + '/palette?exact=true',
        { credentials: 'omit', signal: controller.signal }
      )
      if (response.ok) {
        const result = await response.json()
        if (result.code === 0 && result.data) return result.data
      }
    } catch {
      // Fall back to the storefront proxy if direct access fails.
    } finally {
      clearTimeout(timeout)
    }
  }
  return http.get('/public/products/app/' + props.appId + '/palette?exact=' + withPreview)
}

async function prepareExact(data: PaletteResponse, id: number, first: Promise<PaletteResponse | null>) {
  const result = await first
  if (generation !== id || (result && (result.schema !== data.schema || result.colors?.join() !== data.colors.join()))) return
  let preview = result?.preview
  // Same pending-render protocol as the mini-program. Keep the image usable while waiting.
  for (let attempt = 0; attempt < 14 && (preview?.pending || (!preview && attempt < 2)); attempt++) {
    await new Promise(resolve => setTimeout(resolve, Math.min(4000, 800 * (attempt + 1))))
    if (generation !== id) return
    const next = await loadPalette().catch(() => null)
    if (generation !== id) return
    if (!next) continue
    if (next.schema !== data.schema || next.colors?.join() !== data.colors.join()) return
    preview = next.preview
  }
  if (!preview || preview.pending || !canvas.value) return
  try {
    const layers = compilePreview(preview, data.colors.length,
      text => Uint8Array.from(atob(text), c => c.charCodeAt(0)).buffer)
    const ctx = canvas.value.getContext('2d')
    if (!layers.matched || !ctx) return
    const frame = ctx.createImageData(454, 454)
    const render = (values: string[]) => {
      layers.paint(frame.data, values)
      ctx.putImageData(frame, 0, 0)
    }
    render(comparing ? initial : colors.value)
    paint = render
    matched.value = layers.matched
    exact.value = true
  } catch {
    // Invalid or incomplete layers must not replace the image fallback.
  }
}

async function open() {
  const id = generation
  dialog.value?.showModal()
  if (busy.value || colors.value.length) return
  busy.value = true
  // Keep editing independent of the larger pixel and mask download.
  const metadata = loadPalette(false).catch(() => null)
  const preview = loadPalette().catch(() => null)
  const data = (await metadata) ?? (await preview)
  if (generation !== id) return
  manual.value = !data?.colors?.length
  fromBuild.value = !!data?.fromBuild
  initial = data?.colors?.length ? data.colors : ['FFFFFF']
  set(initial)
  busy.value = false
  if (data?.colors?.length) void prepareExact(data, id, preview)
  if (exact.value || !data?.regions?.length || !props.image) return
  const img = new Image()
  img.crossOrigin = 'anonymous'
  img.src = props.canvasImage || props.image
  try {
    await img.decode()
    if (generation !== id || exact.value || !canvas.value || img.naturalWidth !== img.naturalHeight) return
    const ctx = canvas.value.getContext('2d')!
    ctx.clearRect(0,0,454,454)
    ctx.drawImage(img,0,0,454,454)
    const frame = ctx.getImageData(0,0,454,454)
    const layers = masks(frame.data.slice(),454,data)
    matched.value = layers.matched
    paint = values => { layers.paint(frame.data,values); ctx.putImageData(frame,0,0) }
    paint(colors.value)
  } catch { if (!exact.value) matched.value = 0 }
}
</script>
<style scoped>
.palette-launch,.palette-dialog button{border:0;border-radius:12px;padding:10px 16px;background:#eaf1ff;color:#1749ac;font:inherit;cursor:pointer}
.palette-launch{display:flex;align-items:center;justify-content:center;gap:12px;width:100%;min-height:48px;font-weight:600}
.palette-launch:hover{background:#dae7ff}
.swatches{display:flex;padding-left:5px}
.swatches span{width:19px;height:19px;border-radius:50%;border:2px solid white;margin-left:-5px;box-shadow:0 0 0 1px #14294b14}
.palette-dialog{box-sizing:border-box;width:min(1064px,96vw);max-width:none;max-height:94dvh;border:none;border-radius:26px;background:white;color:#152236;padding:16px;margin:auto;font:15px/1.4 system-ui;overscroll-behavior:contain}
.palette-dialog *{box-sizing:border-box}
.palette-dialog::backdrop{background:#07132399}
.palette-dialog button{padding:0;background:transparent;color:#245fee;font-size:14px}
.palette-dialog button:disabled{opacity:.45;cursor:default}
.layout{display:grid;grid-template-columns:47% 53%}
header,footer,h3,.presets,.slots,.choices,.field{display:flex;align-items:center;justify-content:space-between;gap:12px}
strong{font-size:23px;overflow-wrap:anywhere}
small,p,summary{font-size:14px;font-weight:400;color:#64758a}
section{background:radial-gradient(#40516a,#101620 75%);color:white;border-radius:20px;padding:32px;display:flex;flex-direction:column;justify-content:space-between;position:sticky;top:0;align-self:start;height:min(760px,88dvh);gap:14px}
section small{color:#c6ceda}
canvas,img{display:block;align-self:center;width:min(100%,394px,calc(88dvh - 300px));aspect-ratio:1;object-fit:contain;min-height:0}
.palette-dialog .compare{background:#ffffff18;color:white;border-radius:24px;padding:10px 16px;touch-action:none;user-select:none;-webkit-touch-callout:none}
.compare:active{outline:1px solid white}
article{min-width:0;padding:24px 32px 12px}
.palette-dialog .close{position:absolute;right:38px;top:36px;font-size:24px;width:36px;height:36px;color:#152236}
h3{font-size:17px;margin:22px 0 14px;font-weight:600}
h3>:first-child:not(label){margin-left:auto}
.palette-dialog .presets button,.palette-dialog .slots button,.field{background:#f4f6fa;border-radius:12px;color:#152236;padding:12px}
.presets button{flex:1}
.presets span{display:flex;overflow:hidden;border-radius:6px;margin-bottom:7px}
.presets i{flex:1;height:28px}
.slots{overflow:auto;padding:5px;margin:-5px}
.palette-dialog .slots button{flex:0 0 calc((100% - 60px)/6);padding:10px 0}
.slots i,.palette-dialog .choices button{display:block;width:30px;height:30px;border-radius:50%;box-shadow:inset 0 0 0 1px #10203022}
.slots i{margin:0 auto 6px}
.palette-dialog [aria-pressed=true]{outline:2px solid #245fee;outline-offset:2px;color:#245fee}
.field{gap:2px;font:16px monospace}
input{border:none;background:transparent;color:inherit;font:inherit;width:7ch}
input[type=color]{width:28px;height:26px;cursor:pointer;padding:0;margin-right:8px}
input::-webkit-color-swatch-wrapper{padding:1px}
input::-webkit-color-swatch{border:none;border-radius:50%}
.choices{gap:8px;flex-wrap:wrap}
details{margin-top:16px}
summary{cursor:pointer}
textarea{width:100%;padding:10px;border:1px solid #ccd4de;border-radius:10px;font:14px monospace;margin:8px 0}
.dock{border-top:1px solid #e0e6ef;margin-top:12px;background:white;padding-top:1px}
.palette-dialog .guide-toggle{display:flex;justify-content:space-between;align-items:center;text-align:left;width:100%;min-height:44px;font-weight:600}
.guide-toggle span{font-size:20px}
#palette-guide{font-size:14px;line-height:1.55;overflow-wrap:anywhere}
.instructions{margin-top:14px;background:#f3f7ff;border-radius:12px;padding:14px 16px 4px;font-size:14px;line-height:1.5;overflow-wrap:anywhere}
.instructions ol{padding-left:21px;margin:8px 0 0}
.instructions li{margin-bottom:8px}
.instructions li::marker{color:#245fee;font-weight:600}
.dock{padding-top:10px}
.palette-dialog .copy{background:#245fee;color:white;width:100%;height:50px;font-size:16px;font-weight:600}
button:hover{filter:brightness(.94)}
@media(max-width:850px){
.palette-dialog{width:100%;height:100dvh;max-height:100dvh;border-radius:0;padding:0}
.layout{display:block}
section{height:auto;z-index:2;border-radius:0 0 20px 20px;padding:12px 18px;gap:6px}
section header{padding-right:36px}
strong{font-size:17px}
canvas,img{width:min(22dvh,65vw)}
.palette-dialog .close{position:fixed;top:7px;right:6px;z-index:3;color:white}
article{padding:0 18px 8px}
article header{display:none}
h3{margin:14px 0 10px}
.slots,.presets{gap:8px}
.palette-dialog .slots button{flex-basis:max(40px,calc((100% - 40px)/6))}
.palette-dialog .presets button{padding:8px}
.choices{display:grid;grid-template-columns:repeat(6,1fr);justify-items:center;row-gap:12px}
.instructions{font-size:13px;scroll-margin-top:42dvh}
.dock{position:sticky;bottom:0;padding-bottom:max(10px,env(safe-area-inset-bottom))}
small,p,summary{font-size:12px}
p{margin:8px 0}
.palette-dialog .compare{padding:7px 12px}
}
@media(max-height:610px){section,.dock{position:static}section{height:auto}canvas,img{width:min(100%,280px)}}
</style>
