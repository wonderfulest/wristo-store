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
    <dialog ref="dialog" class="palette-dialog">
      <header><strong>{{ tr('表盘配色','Watch face colors') }}</strong><button @click="dialog?.close()" :aria-label="tr('关闭','Close')">×</button></header>
      <p v-if="busy">{{ tr('正在读取颜色…','Loading colors…') }}</p>
      <div v-show="!busy" class="palette-body">
        <section>
          <canvas v-show="matched" ref="canvas" width="454" height="454"></canvas>
          <img v-if="!matched && image" :src="image" alt="" />
          <p>{{ matched ? tr('近似预览，部分元素可能不变','Approximate preview. Some elements may stay unchanged.') : tr('仅预览色块，原图不随配色变化','Swatch preview only. Original image remains unchanged.') }}</p>
          <div class="strip"><i v-for="(c,i) in colors" :key="i" :style="{background:'#'+c}"></i></div>
        </section>
        <article>
          <p v-if="!fromBuild">{{ manual ? tr('手动模式，请按手表设置增减颜色项。','Manual mode. Match the number of colors on your watch.') : tr('请核对手表上的颜色顺序和数量。','Check the color order and count on your watch.') }}</p>
          <div class="actions">
            <button @click="set(randomColors(colors.length))">{{ tr('随机','Random') }}</button>
            <button @click="set(initial)">{{ tr('重置','Reset') }}</button>
            <template v-if="manual">
              <button :disabled="colors.length===1" @click="set(colors.slice(0,-1))">−</button>
              <button :disabled="colors.length>=128" @click="set([...colors,'FFFFFF'])">+</button>
            </template>
          </div>
          <label v-for="(color,i) in colors" :key="i">
            <input type="color" :value="'#'+color" @input="edit(i, $event)" />
            Color {{ i+1 }} <code>#{{ color }}</code>
          </label>
          <textarea v-model="draft" aria-label="Color Code" spellcheck="false" @input="message=''"></textarea>
          <div class="actions">
            <button :disabled="!parsed" @click="parsed && set(parsed)">{{ tr('应用','Apply') }}</button>
            <button :disabled="!parsed" @click="copy">{{ tr('复制代码','Copy code') }}</button>
          </div>
          <p role="status">{{ parsed ? message : tr('请输入十六进制字符，位数为 ','Required HEX digits · ') + colors.length*6 }}</p>
          <p>{{ tr('仅适用于设置中有 Color Code 的版本。请核对颜色项后粘贴保存，清空可恢复单项设置。','Only for versions with Color Code. Check the color slots before pasting. Clear the code to use individual colors.') }}</p>
        </article>
      </div>
    </dialog>
  </Teleport>
</template>
<script setup lang="ts">
import { computed, ref, onBeforeUnmount } from 'vue'
import { masks, parseCode, randomColors, type Palette } from '@/utils/facePalette'
import http from '@/config/axios'

const props = defineProps<{ appId: number|string; image: string; canvasImage?: string; zh: boolean }>()
const tr = (cn:string,en:string) => props.zh ? cn : en
const dialog = ref<HTMLDialogElement>()
const canvas = ref<HTMLCanvasElement>()
const colors = ref<string[]>([])
const draft = ref(''), message = ref('')
const busy = ref(false), matched = ref(0), manual = ref(false), fromBuild = ref(false)
const parsed = computed(() => parseCode(draft.value.trim(),colors.value.length))
let generation = 0
onBeforeUnmount(() => { generation++ })
let initial: string[] = []
let paint: ((values:string[])=>void) | undefined
function set(values:string[]) {
  colors.value = values.slice()
  draft.value = values.join('')
  message.value = ''
  paint?.(values)
}
function edit(i:number,event:Event) {
  const next = colors.value.slice()
  next[i] = (event.target as HTMLInputElement).value.slice(1).toUpperCase()
  set(next)
}
async function copy() {
  if (!parsed.value) return
  set(parsed.value)
  try {
    await navigator.clipboard.writeText(draft.value)
    message.value = tr('已复制','Copied')
  } catch {
    dialog.value?.querySelector('textarea')?.select()
    message.value = tr('请手动复制','Select and copy manually')
  }
}
async function open() {
  const id = generation
  dialog.value?.showModal()
  if (busy.value) return
  if (colors.value.length) return
  busy.value = true
  const request: Promise<Palette> = http.get('/public/products/app/'+props.appId+'/palette')
  const data = await request.catch(() => null)
  if (generation !== id) return
  manual.value = !data?.colors?.length
  fromBuild.value = !!data?.fromBuild
  initial = data?.colors?.length ? data.colors : ['FFFFFF']
  set(initial)
  busy.value = false
  if (!data?.regions?.length || !props.image) return
  const img = new Image()
  img.crossOrigin = 'anonymous'
  img.src = props.canvasImage || props.image
  try {
    await img.decode()
    if (generation !== id || !canvas.value || img.naturalWidth !== img.naturalHeight) return
    const ctx = canvas.value.getContext('2d')!
    ctx.clearRect(0,0,454,454)
    ctx.drawImage(img,0,0,454,454)
    const frame = ctx.getImageData(0,0,454,454)
    const layers = masks(frame.data.slice(),454,data)
    matched.value = layers.matched
    paint = values => { layers.paint(frame.data,values); ctx.putImageData(frame,0,0) }
    paint(colors.value)
  } catch { matched.value = 0 }
}
</script>
<style scoped>
.palette-launch,.palette-dialog button{border:0;border-radius:12px;padding:10px 16px;background:#eaf1ff;color:#1749ac;font:inherit;cursor:pointer}
.palette-launch{display:flex;align-items:center;justify-content:center;gap:12px;width:100%;min-height:48px;font-weight:600}
.palette-launch:hover{background:#dae7ff}
.swatches{display:flex;padding-left:5px}
.swatches span{width:19px;height:19px;border-radius:50%;border:2px solid white;margin-left:-5px;box-shadow:0 0 0 1px #14294b14}
.palette-dialog{box-sizing:border-box;width:min(780px,94vw);max-height:90dvh;overflow:auto;border:0;border-radius:20px;background:white;color:#152239;padding:20px;margin:auto;font:15px/1.5 system-ui}
.palette-dialog::backdrop{background:#07132399}
header,label,.actions,.strip{display:flex;align-items:center;gap:10px}
header{justify-content:space-between;font-size:18px;position:sticky;top:-20px;z-index:2;background:white;padding:6px 0}
.palette-body{display:grid;grid-template-columns:1fr 1fr;align-items:start;gap:20px}
section{box-sizing:border-box;text-align:center;background:#172536;padding:18px;color:white;border-radius:16px;position:sticky;top:48px}
canvas,img{width:100%;max-width:36vh;aspect-ratio:1;object-fit:contain}
p{font-size:13px;opacity:.8;margin:8px 0}
.strip{gap:0;border-radius:6px;overflow:hidden}
i{flex:1;height:22px}
label{border-bottom:1px solid #e7ebf1;padding:7px 0}
code{margin-left:auto}
input{height:34px;border:none;background:none;cursor:pointer}
textarea{box-sizing:border-box;width:100%;padding:10px;border:1px solid #ccd4de;border-radius:10px;font:14px monospace;margin:12px 0;overflow-wrap:anywhere}
button:disabled{opacity:.4}
@media(max-width:640px){.palette-body{display:block}header{top:-14px}section{margin-bottom:12px;top:40px;padding:10px;z-index:1}canvas,img{max-width:21vh}.palette-dialog{padding:14px}.actions{flex-wrap:wrap}}
@media(max-height:560px){section{position:static}}
</style>
