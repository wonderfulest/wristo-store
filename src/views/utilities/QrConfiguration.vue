<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { useUserStore } from '@/store/user'
import { useLocaleStore } from '@/store/locale'
import { redirectToSsoLogin } from '@/utils/ssoRedirect'
import { getQrCodes, saveQrCodes, previewQrCode, uploadQrImage, type QrItem, type QrState, type QrImage } from '@/api/utilities'
import { applyTextareaEdit, applySelectedTextareaEdit, normalizeTextareaText, pasteTextareaText } from '@/utils/qrText'
import QrSyncStatus from './QrSyncStatus.vue'
const reviewLatest = ref(false)
const activeId = ref(''), removeId = ref(''), dragOver = ref(false), guestImage = ref('')
const fileInput = ref<HTMLInputElement|null>(null)
const activeItem = computed(()=>items.value.find(i=>i.itemId===activeId.value))
const user = useUserStore(), locale = useLocaleStore()
const copy = (en: string, zh: string) => locale.currentLocale.startsWith('zh') ? zh : en
const items = ref<QrItem[]>([]), saved = ref<QrState>({revision:0,items:[]})
const loaded = ref(false), busy = ref(false), conflict = ref(false), error = ref(''), message = ref('')
const previews = ref<Record<string,{content:string;modules:string[]}>>({}), pending = ref<Record<string,boolean>>({}), previewErrors = ref<Record<string,string>>({})
const templates = ref<Record<string,string>>({})
const modes = ref<Record<string,'text'|'image'>>({}), uploading = ref<Record<string,boolean>>({}), uploadErrors = ref<Record<string,string>>({})
const imageQuality = ref<'high'|'compact'>('high')
const hasUploads = computed(()=>Object.values(uploading.value).some(Boolean))
let generation = 0
const imageRequests: Record<string,number> = {}
const requests: Record<string,number> = {}
const bytes = (s:string) => new TextEncoder().encode(s).length
const invalidSurrogate = (s:string) => /[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?:^|[^\uD800-\uDBFF])[\uDC00-\uDFFF]/u.test(s)
const contentValid = (s:string) => !!s.trim() && bytes(s)<=180 && !/[\u0000-\u0008\u000B-\u000C\u000E-\u001F\u007F-\u009F]/.test(s) && !invalidSurrogate(s)
const labelValid = (s:string) => !!s.trim() && [...s.trim()].length<=40 && !/[\u0000-\u001F\u007F-\u009F]/.test(s) && !invalidSurrogate(s)
const valid = computed(() => items.value.every(i => labelValid(i.label) && (modes.value[i.itemId]==='image' ? !!i.imageData && !uploadErrors.value[i.itemId] : contentValid(i.content))))
const serialize = (i:QrItem, image=!!i.imageData) => ({itemId:i.itemId,label:i.label.trim(),content:image?'':i.content,...(image?{imageData:i.imageData}:{})})
const payload = () => items.value.map(i=>serialize(i,modes.value[i.itemId]==='image'))
const dirty = computed(()=>JSON.stringify(payload())!==JSON.stringify(saved.value.items.map(i=>serialize(i))))
function validMatrix(rows?:string[]): rows is string[] { return !!rows && rows.length>=21 && rows.length<=57 && rows.every(r=>r.length===rows.length && /^[01]+$/.test(r)) }
function accept(state:QrState, keep=false) {
 saved.value=state
 state.items.forEach(i=>{templates.value[i.itemId] ||= 'text'})
 if(!keep) { items.value=state.items.map(i=>({...i})); modes.value=Object.fromEntries(state.items.map(i=>[i.itemId,i.imageData?'image':'text'])); uploadErrors.value={}; previews.value={}; state.items.forEach(i=>{if(validMatrix(i.modules)) previews.value[i.itemId]={content:i.content,modules:i.modules}}) }
}
async function load(keep=false) {
 if(busy.value || !user.userInfo) return
 const g=generation; busy.value=true; error.value=''
 try { const state=await getQrCodes(); if(g!==generation)return; accept(state,keep); reviewLatest.value=keep; loaded.value=true; conflict.value=false; message.value=keep?copy('Latest saved codes loaded below. Your draft is kept. Review both, then explicitly save your draft.','下方已加载最新保存内容，草稿已保留。请核对后再次保存草稿。'):'' }
 catch {if(g===generation) error.value=copy('Could not load your QR codes. Retry before editing or saving.','无法加载二维码，请重试后再编辑或保存。')}
 finally{if(g===generation)busy.value=false}
}
function add() {if(!loaded.value||busy.value||items.value.length>=3)return; const id=['qr-1','qr-2','qr-3'].find(id=>!items.value.some(i=>i.itemId===id))!; templates.value[id]='text'; modes.value[id]='text'; delete uploadErrors.value[id]; items.value.push({itemId:id,label:copy('My QR code','我的二维码'),content:''})}
function remove(id:string) {imageRequests[id]=(imageRequests[id]||0)+1; delete uploading.value[id]; delete uploadErrors.value[id]; items.value=items.value.filter(i=>i.itemId!==id); requests[id]=(requests[id]||0)+1; delete previews.value[id]; delete pending.value[id]}
function changed(id:string) {requests[id]=(requests[id]||0)+1; delete previews.value[id]; delete previewErrors.value[id]; pending.value[id]=false;message.value=''}
const beforeEdits = new WeakMap<QrItem,{raw:string;start:number;end:number;inputType:string}>()
function beforeContentEdit(item:QrItem,event:Event) {
 const input=event as InputEvent,target=event.target as HTMLTextAreaElement
 if(input.isComposing) { beforeEdits.delete(item); return }
 beforeEdits.set(item,{raw:item.content,start:target.selectionStart,end:target.selectionEnd,inputType:input.inputType})
}
async function editContent(item:QrItem,event:Event) {
 if ((event as InputEvent).isComposing) return
 const target=event.target as HTMLTextAreaElement
 const start=target.selectionStart,end=target.selectionEnd,direction=target.selectionDirection,g=generation
 const before=beforeEdits.get(item)
 beforeEdits.delete(item)
 const content=before?.raw===item.content ? applySelectedTextareaEdit(item.content,target.value,before.start,before.end,before.inputType) : applyTextareaEdit(item.content,target.value)
 item.content=content
 changed(item.itemId)
 await nextTick()
 if(g===generation && target.isConnected && item.content===content) target.setSelectionRange(start,end,direction)
}
async function pasteContent(item:QrItem,event:ClipboardEvent) {
 const target=event.target as HTMLTextAreaElement
 const clipboard=event.clipboardData?.getData('text/plain') || ''
 const start=target.selectionStart,end=target.selectionEnd
 item.content=pasteTextareaText(item.content,start,end,clipboard)
 changed(item.itemId)
 await nextTick()
 target.value=normalizeTextareaText(item.content)
 const cursor=start+normalizeTextareaText(clipboard).length
 target.setSelectionRange(cursor,cursor)
}
async function preview(item:QrItem) {
 if(!contentValid(item.content)||!loaded.value)return
 const g=generation,id=item.itemId,content=item.content,n=requests[id]=(requests[id]||0)+1
 pending.value[id]=true;previewErrors.value[id]=''
 try {const result=await previewQrCode(content);if(g!==generation||requests[id]!==n||!items.value.some(i=>i.itemId===id&&i.content===content))return;if(!validMatrix(result.modules))throw Error('matrix');previews.value[id]={content,modules:result.modules}}
 catch{if(g===generation&&requests[id]===n)previewErrors.value[id]=copy('Preview failed. Please try again.','预览失败，请重试。')}
 finally{if(g===generation&&requests[id]===n)pending.value[id]=false}
}
async function save() {
 if(!loaded.value||busy.value||hasUploads.value||!valid.value||conflict.value)return
 const g=generation;busy.value=true;error.value='';message.value=''
 try{const result=await saveQrCodes({revision:saved.value.revision,items:payload()});if(g!==generation)return;accept(result);reviewLatest.value=false;activeId.value='';removeId.value='';message.value=copy('Saved. Waiting for your watch to receive the update.','已保存，正在等待手表接收更新。')}
 catch(e){if(g!==generation)return;const err=e as {code?:number;response?:{status?:number;data?:{code?:number}}};if(err.code===409||err.response?.status===409||err.response?.data?.code===409)conflict.value=true;else error.value=copy('Save failed. Your draft is kept. Please retry.','保存失败，草稿已保留，请重试。')}
 finally{if(g===generation)busy.value=false}
}
function switchMode(item:QrItem,event:Event) {
 const id=item.itemId
 modes.value[id]=(event.target as HTMLSelectElement).value as 'text'|'image'
 imageRequests[id]=(imageRequests[id]||0)+1
 uploading.value[id]=false
 changed(id)
}
async function upload(item:QrItem,event:Event) {
 const input=event.target as HTMLInputElement,file=input.files?.[0]
 input.value=''
 if(!file)return
 const id=item.itemId,g=generation,n=imageRequests[id]=(imageRequests[id]||0)+1
 uploading.value[id]=false; uploadErrors.value[id]=''; message.value=''
 if(!['image/png','image/jpeg'].includes(file.type)||file.size>2*1024*1024) {
  uploadErrors.value[id]=copy('Choose a PNG or JPEG no larger than 2 MiB.','请选择不超过 2 MiB 的 PNG 或 JPEG 图片。'); return
 }
 uploading.value[id]=true
 try {
  const result=await uploadQrImage(file)
  if(g!==generation||imageRequests[id]!==n||!items.value.includes(item)||modes.value[id]!=='image')return
  if(!result.imageData?.match(/^data:image\/(png|jpeg);base64,/)||!imagePreview(result.image))throw Error('image')
  item.imageData=result.imageData;item.image=result.image;item.highImage=result.highImage
 } catch {
  if(g===generation&&imageRequests[id]===n)uploadErrors.value[id]=copy('Upload failed. Choose the image again; your previous image is kept.','上传失败，请重新选择图片；原图片已保留。')
 } finally {if(g===generation&&imageRequests[id]===n)uploading.value[id]=false}
}

function edit(item:QrItem) { activeId.value=item.itemId;error.value='';message.value='';if(guestImage.value)void applyGuest() }
function cancelEdit() { reviewLatest.value=false;accept(saved.value);activeId.value='';removeId.value='';error.value='' }
function addText() { add();const item=items.value[items.value.length-1];if(item)edit(item) }
async function pick(file?:File) {
 if(!file||busy.value||hasUploads.value)return
 if(!['image/png','image/jpeg'].includes(file.type)||file.size>2*1024*1024){error.value=copy('Choose a PNG or JPEG no larger than 2 MB.','请选择不超过 2 MB 的 PNG 或 JPG 图片。');return}
 error.value=''
 if(!user.userInfo){
  const reader=new FileReader();reader.onload=()=>{guestImage.value=String(reader.result)};reader.readAsDataURL(file);return
 }
 if(!loaded.value)return
 let item=activeItem.value
 if(!item){if(items.value.length>=3)return;add();item=items.value[items.value.length-1];activeId.value=item.itemId}
 modes.value[item.itemId]='image'
 await upload(item,{target:{files:[file],value:''}} as unknown as Event)
}
function choose(event:Event){const input=event.target as HTMLInputElement;void pick(input.files?.[0]);input.value=''}
function drop(event:DragEvent){dragOver.value=false;void pick(event.dataTransfer?.files[0])}
function pasteImage(event:ClipboardEvent){
 if((event.target as HTMLElement).closest('input,textarea'))return
 const file=event.clipboardData?.files[0];if(file){event.preventDefault();void pick(file)}
}
function login(){
 try{if(guestImage.value)sessionStorage.setItem('qr-pocket:upload-draft',guestImage.value)}
 catch{error.value=copy('Your browser could not keep this image. After signing in, select it again.','浏览器无法保留图片，请登录后重新选择。')}
 redirectToSsoLogin('store')
}
async function applyGuest(){
 const data=guestImage.value;if(!data)return
 try{const blob=await (await fetch(data)).blob();await pick(new File([blob],'qr-code.png',{type:blob.type}));if(activeItem.value?.imageData&&!uploadErrors.value[activeItem.value.itemId]){guestImage.value='';try{sessionStorage.removeItem('qr-pocket:upload-draft')}catch{}}}catch{error.value=copy('Please select your image again.','请重新选择二维码图片。')}
}
async function restoreGuest(){
 try{guestImage.value=sessionStorage.getItem('qr-pocket:upload-draft')||''}catch{return}
 if(!guestImage.value)return
 if(items.value.length>=3){message.value=copy('Your selected picture is kept. Edit a code below to replace it.','已保留刚才选择的图片，请编辑下方一个二维码进行替换。');return}
 await applyGuest()
}
async function deleteCode(){
 const id=removeId.value;if(!id)return
 remove(id);await save()
 // Keep the edited list as a draft on failure; the next save retries deletion.
}

function selectedImage(item:QrItem) { return imageQuality.value==='high' && item.highImage ? item.highImage : item.image }
function imageCaption(item:QrItem) {
 const image=selectedImage(item),size=image?.size||128,colors=image?.palette.length||4
 const tier=image?.encoding==='rle4'?copy('High quality','高清档'):copy('Compatibility','兼容档')
 return `${tier} · ${size} × ${size} · ${colors} ${copy('colors','色')}`
}
function imagePreview(image?:QrImage) {
 if(!image||!Array.isArray(image.palette)||image.palette.some(c=>!Number.isInteger(c)||c<0||c>0xffffff))return ''
 if(image.encoding==='rle4') {
  const size=image.size
  if(!Number.isInteger(size)||size!<128||size!>308||image.palette.length!==16||new Set(image.palette).size!==16||!image.data||image.data.length>16384)return ''
  try {
   const bytes=Uint8Array.from(atob(image.data),c=>c.charCodeAt(0))
   if(!bytes.length)return ''
   let position=0;const rects:string[]=[]
   for(let i=0;i<bytes.length;){
    const token=bytes[i++],color=token&15;let count=(token>>4)+1
    if(count===16){if(i>=bytes.length)return '';count+=bytes[i++]}
    if(color>=16||position+count>size!*size!)return ''
    while(count){
     const x=position%size!,y=Math.floor(position/size!),n=Math.min(count,size!-x)
     rects.push(`<rect x="${x}" y="${y}" width="${n}" height="1" fill="#${image.palette[color].toString(16).padStart(6,'0')}"/>`)
     position+=n;count-=n
    }
   }
   if(position!==size!*size!)return ''
   return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" shape-rendering="crispEdges">${rects.join('')}</svg>`)
  } catch{return ''}
 }
 if(image.encoding||image.size)return ''
 let rows=image.rows
 if(!rows&&image.data){
  try {
   const bytes=Uint8Array.from(atob(image.data),c=>c.charCodeAt(0))
   if(bytes.length!==4096)return ''
   rows=Array.from({length:128},(_,y)=>Array.from(bytes.slice(y*32,(y+1)*32),b=>b.toString(16).padStart(2,'0')).join(''))
  } catch{return ''}
 }
 if(!rows||image.palette.length!==4||rows.length!==128||rows.some(r=>!/^[0-9a-f]{64}$/.test(r)))return ''
 const rects=rows.map((row,y)=>Array.from(row).map((cell,x)=>{
  const value=parseInt(cell,16)
  return [value>>2,value&3].map((color,offset)=>`<rect x="${x*2+offset}" y="${y}" width="1" height="1" fill="#${image.palette[color].toString(16).padStart(6,'0')}"/>`).join('')
 }).join('')).join('')
 return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" shape-rendering="crispEdges">${rects}</svg>`)
}
const imagePreviews = computed(()=>Object.fromEntries(items.value.filter(i=>i.image).map(i=>[i.itemId,imagePreview(selectedImage(i))])))
function applyTemplate(item:QrItem) {if(item.content)return;const type=templates.value[item.itemId]||'text';item.content=({text:'Your text',url:'https://example.com',tel:'tel:+1234567890',mail:'mailto:hello@example.com',wifi:'WIFI:T:WPA;S:NetworkName;P:Password;;'} as Record<string,string>)[type];changed(item.itemId)}
watch(()=>user.userInfo,()=>{generation++;reviewLatest.value=false;guestImage.value='';items.value=[];saved.value={revision:0,items:[]};previews.value={};pending.value={};previewErrors.value={};templates.value={};modes.value={};uploading.value={};uploadErrors.value={};loaded.value=false;busy.value=false;conflict.value=false;error.value='';message.value='';activeId.value='';removeId.value='';if(user.userInfo)void load().then(()=>{if(loaded.value)void restoreGuest()})}, {immediate:true})
onBeforeUnmount(()=>{generation++;items.value=[];previews.value={}})
</script>
<template>
<div class="qr-layout" @paste="pasteImage">
 <section class="workspace">
  <p v-if="error" role="alert" class="error">{{ error }}</p>
  <p v-if="message" role="status" class="success">{{ message }}</p>
  <p v-if="user.userInfo&&!loaded&&busy" role="status">{{ copy('Loading your codes…','正在加载二维码…') }}</p>
  <button v-if="user.userInfo&&!loaded&&!busy" @click="load()">{{ copy('Retry loading','重新加载') }}</button>
  <div v-if="!activeId" class="upload-zone" :class="{dragging:dragOver}" @dragover.prevent="dragOver=true" @dragleave="dragOver=false" @drop.prevent="drop">
   <template v-if="items.length<3"><span class="upload-symbol" aria-hidden="true">＋</span><h2><span class="desktop-hint">{{ copy('Drop your QR picture here','将二维码图片拖到这里') }}</span><span class="mobile-hint">{{ copy('Add your QR picture','添加二维码图片') }}</span></h2><p class="desktop-hint">{{ copy('Paste a screenshot, or choose an image','也可以粘贴截图，或选择图片') }}</p><p class="mobile-hint">{{ copy('Choose a screenshot or saved image','从相册选择截图或保存的图片') }}</p><button class="primary" :disabled="busy||hasUploads||!!user.userInfo&&!loaded" @click="fileInput?.click()">{{ copy('Choose QR picture','选择二维码图片') }}</button><p class="hint">PNG / JPG · {{ copy('Up to 2 MB','最大 2 MB') }}</p></template>
   <template v-else><h2>{{ copy('All 3 spaces are filled','已保存 3 个二维码') }}</h2><p>{{ copy('Choose a code below to replace its picture.','选择下方二维码，替换图片即可。') }}</p></template>
   <input ref="fileInput" class="file-input" type="file" accept="image/png,image/jpeg" aria-label="QR image" @change="choose">
  </div>
  <div v-if="!user.userInfo" class="guest"><img v-if="guestImage" :src="guestImage" :alt="copy('Selected picture','已选择图片')"><p>{{ copy('Sign in to save and sync to your watch.','登录后保存并同步到手表。') }}</p><button @click="login">{{ copy('Sign in and continue','登录并继续') }}</button></div>
  <button v-if="loaded&&!activeId&&items.length<3" class="text-link" :disabled="busy" @click="addText">{{ copy('Or use text / a link →','也可以输入文字或链接 →') }}</button>
  <div v-if="conflict" class="conflict" role="alert"><p>{{ copy('Codes changed elsewhere. Your draft is kept. Reload the latest saved codes before saving again.','二维码已在其他地方更新，草稿已保留。请加载最新内容后再次保存。') }}</p><button :disabled="busy" @click="load(true)">{{ copy('Reload and keep draft','加载最新内容并保留草稿') }}</button></div>
  <details v-if="conflict||reviewLatest" open><summary>{{ copy('Latest saved codes','最新已保存内容') }}</summary><p v-for="item in saved.items" :key="item.itemId">{{ item.label }}<img v-if="item.imageData" :src="item.imageData" class="original-preview" alt=""><span v-else>{{ item.content }}</span></p></details>
  <form v-if="activeItem" class="editor" @submit.prevent="save">
   <fieldset v-for="item in [activeItem]" :key="item.itemId" :disabled="busy||!loaded">
    <legend>{{ copy('Preview on your watch','确认手表显示效果') }}</legend>
    <template v-if="modes[item.itemId]==='image'">
     <p v-if="uploading[item.itemId]" role="status">{{ copy('Preparing preview…','正在生成预览…') }}</p><p v-if="uploadErrors[item.itemId]" class="error" role="alert">{{ uploadErrors[item.itemId] }}</p>
     <div v-if="imagePreviews[item.itemId]" class="watch-preview"><img :src="imagePreviews[item.itemId]" :alt="copy('Watch preview','手表效果预览')"></div>
     <p class="hint">{{ copy('Keep the whole code visible. Check scanning on your watch.','请确认码完整、清晰，并在手表上检查扫码效果。') }}</p>
     <label class="replace-button">{{ copy('Choose another picture','重新选择图片') }}<input type="file" accept="image/png,image/jpeg" @change="upload(item,$event)"></label>
    </template>
    <template v-else><label :for="`qr-content-${item.itemId}`">{{ copy('QR content','二维码内容') }}</label><textarea :id="`qr-content-${item.itemId}`" :value="normalizeTextareaText(item.content)" rows="4" spellcheck="false" autocomplete="off" @beforeinput="beforeContentEdit(item,$event)" @input="editContent(item,$event)" @compositionstart="changed(item.itemId)" @compositionend="editContent(item,$event)" @paste.prevent="pasteContent(item,$event)"/><p class="hint" :class="{error:!contentValid(item.content)}">{{ bytes(item.content) }} / 180 UTF-8 {{ copy('bytes · Text is saved exactly as entered.','字节 · 按原样保存输入内容。') }}</p><p v-if="!contentValid(item.content)" class="hint error">{{ copy('Enter nonblank text within 180 bytes. Line breaks and tabs are allowed; other control characters are not.','内容不能为空，且不能超过 180 字节。允许换行和制表符，不允许其他控制字符。') }}</p>
 <div class="template-row"><label :for="`template-${item.itemId}`">{{ copy('Starter template','填写模板') }}</label><select :id="`template-${item.itemId}`" v-model="templates[item.itemId]"><option value="text">{{ copy('Plain text','普通文字') }}</option><option value="url">URL</option><option value="tel">{{ copy('Phone','电话') }}</option><option value="mail">Email</option><option value="wifi">Wi-Fi</option></select><button type="button" :disabled="!!item.content" @click="applyTemplate(item)">{{ copy('Insert into empty content','插入到空白内容') }}</button></div>
 <div class="actions"><button type="button" :disabled="!contentValid(item.content)||pending[item.itemId]" @click="preview(item)">{{ copy('Preview QR','预览二维码') }}</button></div>
 <p v-if="previewErrors[item.itemId]" class="error" role="alert">{{ previewErrors[item.itemId] }}</p>
 <svg v-if="previews[item.itemId]?.content===item.content" class="qr-preview" :viewBox="`0 0 ${previews[item.itemId].modules.length+8} ${previews[item.itemId].modules.length+8}`" role="img" :aria-label="copy('QR code preview','二维码预览')" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="white"/><template v-for="(row,y) in previews[item.itemId].modules" :key="y"><template v-for="(cell,x) in row" :key="x"><rect v-if="cell==='1'" :x="x+4" :y="y+4" width="1" height="1" fill="black"/></template></template></svg></template>
    <label :for="`qr-label-${item.itemId}`">{{ copy('Name (optional to edit)','名称（可修改）') }}</label><input :id="`qr-label-${item.itemId}`" v-model="item.label" maxlength="40" autocomplete="off"><p v-if="!labelValid(item.label)" class="error hint">{{ copy('Enter a name of 1–40 characters.','请输入 1–40 个字符的名称。') }}</p>
    <details class="advanced"><summary>{{ copy('More options','更多选项') }}</summary><label :for="`qr-mode-${item.itemId}`">{{ copy('Input type','输入方式') }}</label><select :id="`qr-mode-${item.itemId}`" :value="modes[item.itemId]" @change="switchMode(item,$event)"><option value="image">{{ copy('Picture','图片') }}</option><option value="text">{{ copy('Text / link','文字 / 链接') }}</option></select><template v-if="item.highImage"><label for="quality">{{ copy('Preview for watch','预览设备') }}</label><select id="quality" v-model="imageQuality"><option value="high">Venu 3 / {{ copy('High-memory watches','高内存设备') }}</option><option value="compact">{{ copy('Other watches / older clients','其他手表 / 旧版客户端') }}</option></select><p class="hint">{{ imageCaption(item) }}</p></template><img v-if="item.imageData" :src="item.imageData" class="original-preview" :alt="copy('Original picture','原图')"></details>
   </fieldset>
   <div class="editor-actions"><button type="button" :disabled="busy||hasUploads" @click="cancelEdit">{{ copy('Cancel','取消') }}</button><button class="primary" :disabled="busy||hasUploads||!valid||conflict||!dirty">{{ busy?copy('Saving…','正在保存…'):copy('Save and sync','保存并同步') }}</button></div>
  </form>
  <template v-if="loaded&&!activeId"><div class="list-title"><h2>{{ copy('Saved codes','已保存的二维码') }}</h2><span>{{ items.length }} / 3</span></div><p v-if="!items.length" class="hint">{{ copy('Your first code starts with an image above.','从上方选择图片，添加你的第一个二维码。') }}</p><article v-for="item in items" :key="item.itemId" class="code-card"><img v-if="item.imageData" :src="item.imageData" alt=""><span v-else class="code-icon" aria-hidden="true">▦</span><div class="code-name"><strong>{{ item.label }}</strong><small>{{ copy('Saved to your account','已保存到账号') }}</small></div><button :disabled="busy" @click="edit(item)">{{ copy('Edit','编辑 / 替换') }}</button><button class="delete" :disabled="busy" :aria-label="copy('Delete ','删除 ')+item.label" @click="removeId=item.itemId">×</button></article></template>
  <div v-if="removeId" class="delete-confirm" role="alert"><p>{{ copy('Delete this code? Offline watches keep their copy until the next sync.','删除这个二维码？离线手表需下次同步后才会移除。') }}</p><button :disabled="busy" @click="removeId=''">{{ copy('Cancel','取消') }}</button><button :disabled="busy" @click="deleteCode">{{ copy('Confirm deletion','确认删除') }}</button></div>
  <button v-if="dirty&&!activeId&&!removeId" :disabled="busy||conflict||!valid" @click="save">{{ copy('Retry saving changes','重试保存更改') }}</button>
  <p class="footnote">{{ copy('Up to 3 static codes, shared by your linked watches.','最多保存 3 个静态二维码，已绑定手表共用。') }}</p>
 </section>
 <QrSyncStatus v-if="user.userInfo&&loaded" :key="String(user.userInfo.id)" :revision="saved.revision" />
 <aside v-else class="start-panel"><h2>{{ copy('Start on your watch','从手表开始') }}</h2><ol><li>{{ copy('Download and open QR Pocket.','下载并打开 QR Pocket。') }}</li><li>{{ copy('Scan the code on your watch.','用手机扫描手表上的二维码。') }}</li><li>{{ copy('Link, then upload a picture here.','完成绑定，直接上传图片。') }}</li></ol></aside>
</div>
</template>
<style scoped>
.qr-layout{display:grid;grid-template-columns:minmax(0,1fr) 310px;gap:32px;align-items:start;color:#183c36}.workspace{min-width:0}.upload-zone{border:1px dashed #b8c9ae;border-radius:22px;background:#f2f6ed;text-align:center;padding:34px 20px}.upload-zone.dragging{background:#e1edd9;border-color:#214d42}.upload-symbol{font-size:42px;line-height:1}.upload-zone h2{font-size:23px;margin:16px 0 8px}p{line-height:1.8;color:#657569}.hint,.footnote{font-size:13px}.file-input{display:none}.mobile-hint{display:none}button{font:inherit;cursor:pointer;min-height:44px;border:1px solid #bccbbc;border-radius:10px;background:white;padding:10px 16px;color:#214d42}.primary{background:#214d42;color:white;border-color:#214d42;padding:12px 24px}button:disabled{opacity:.45;cursor:not-allowed}.text-link{border:0;background:none;padding-left:0;font-size:13px;margin-top:8px}.list-title{display:flex;justify-content:space-between;align-items:center;margin-top:30px}.list-title h2{font-size:18px}.list-title span{color:#6b7d6d;font-size:14px}.code-card{display:flex;gap:16px;align-items:center;background:#fafbf8;border:1px solid #e0e7da;padding:16px;border-radius:15px;margin:12px 0}.code-card img{width:64px;height:64px;object-fit:contain}.code-name{min-width:0;flex:1}.code-name strong{display:block;overflow-wrap:anywhere}.code-name small{display:block;color:#7a897d;margin-top:8px}.code-card button{font-size:13px;white-space:nowrap}.code-card .delete{border:0;background:transparent;padding:8px;font-size:22px}.code-icon{font-size:42px}.footnote{margin-top:24px}.editor{background:white;border:1px solid #dce5d7;border-radius:22px;padding:26px}.editor fieldset{border:0;padding:0;margin:0;min-width:0}.editor legend{font-size:22px;font-weight:600;margin-bottom:20px}.watch-preview{width:228px;height:228px;border:17px solid #263c32;border-radius:50%;box-sizing:border-box;display:flex;align-items:center;justify-content:center;background:white;margin:10px auto 24px}.watch-preview img{width:72%;height:72%;object-fit:contain}.replace-button{position:relative;display:inline-flex;min-height:44px;align-items:center;padding:0 14px;background:#eff4eb;border-radius:10px;cursor:pointer;overflow:hidden}.replace-button input{position:absolute;inset:0;opacity:0;cursor:pointer;width:100%;height:100%}label{display:block;font-size:14px;font-weight:600;margin:16px 0 8px}input,textarea,select{box-sizing:border-box;max-width:100%;width:100%;min-height:46px;padding:12px;border:1px solid #c4d1bd;border-radius:10px;font:inherit;background:white;color:#183c36}textarea{resize:vertical}.editor-actions{display:flex;justify-content:flex-end;gap:12px;margin-top:22px}.advanced{margin-top:20px}.advanced summary{cursor:pointer;font-size:13px;color:#687d6d;padding:12px 0}.original-preview{max-width:100%;max-height:250px;display:block;margin:16px 0}.qr-preview{width:240px;max-width:100%;margin-top:20px}.error{color:#a32828}.success{padding:14px 18px;border-radius:12px;background:#eef5e8;color:#28734c}.conflict,.delete-confirm{padding:18px;background:#fff4de;border-radius:12px;margin:18px 0}.delete-confirm button{margin-right:10px}.start-panel{padding:26px;background:#f0f4eb;border-radius:22px}.start-panel h2{font-size:20px}.start-panel ol{padding-left:20px;color:#64766b;line-height:2}.guest{padding:20px 0}.guest img{max-width:180px;max-height:180px}.template-row{margin:16px 0}.actions{margin-top:14px}button:focus-visible,input:focus-visible,textarea:focus-visible,select:focus-visible,summary:focus-visible{outline:3px solid #579269;outline-offset:3px}@media(max-width:800px){.qr-layout{grid-template-columns:1fr;gap:24px}.upload-zone{padding:28px 16px}.desktop-hint{display:none}.mobile-hint{display:block}.upload-zone h2{font-size:21px}.editor{padding:20px}.editor-actions{position:sticky;bottom:12px;padding:12px;background:#ffffffee;border-radius:12px}.editor-actions .primary{flex:1}.code-card{gap:10px;padding:12px}.code-card img{width:48px;height:48px}.code-card button{padding:8px;font-size:12px}.code-name small{font-size:11px}}
</style>