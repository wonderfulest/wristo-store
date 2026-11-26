import assert from 'node:assert/strict'
import test from 'node:test'
import { readFile } from 'node:fs/promises'
import { transformWithEsbuild } from 'vite'
import { ref, computed, nextTick } from 'vue'

const source = (await readFile(new URL('../src/views/utilities/QrConfiguration.vue', import.meta.url), 'utf8')).split('<script setup lang="ts">')[1].split('</script>')[0].replace(/^import .*$/gm, '')
const { code } = await transformWithEsbuild(`export function harness(deps:any) {const {ref,computed,nextTick,uploadQrImage,saveQrCodes}=deps;const watch=()=>{},onBeforeUnmount=()=>{},useUserStore=()=>({userInfo:{}}),useLocaleStore=()=>({currentLocale:'en'});${source};return {items,modes,loaded,uploading,uploadErrors,valid,hasUploads,upload,remove,switchMode,payload,save,imagePreview,logout:()=>generation++}}`, 'qr-config.ts', {loader:'ts',format:'esm'})
const { harness } = await import(`data:text/javascript;base64,${Buffer.from(code).toString('base64')}`)
const image = {palette:[0,0xffffff,0xff0000,0x00ff00],rows:Array(128).fill('1b'.repeat(32))}
const result = {imageData:'data:image/png;base64,new',image}
function setup() {
 const requests=[]; const saves=[]
 const h=harness({ref,computed,nextTick,uploadQrImage:()=>new Promise(resolve=>requests.push(resolve)),saveQrCodes:async value=>{saves.push(value);return value}})
 h.loaded.value=true;h.items.value=[{itemId:'qr-1',label:'Test',content:'original text',imageData:'data:image/png;base64,old',image}];h.modes.value['qr-1']='image'
 return {h,requests,saves,item:h.items.value[0]}
}
const event=()=>({target:{files:[{type:'image/png',size:100}],value:'file'}})

test('image save sends only original, and text draft survives mode switches',()=>{
 const {h,item}=setup()
 assert.deepEqual(h.payload(),[{itemId:'qr-1',label:'Test',content:'',imageData:'data:image/png;base64,old'}])
 h.switchMode(item,{target:{value:'text'}})
 assert.deepEqual(h.payload(),[{itemId:'qr-1',label:'Test',content:'original text'}])
 h.switchMode(item,{target:{value:'image'}})
 assert.equal(h.payload()[0].imageData,'data:image/png;base64,old')
})
test('pending upload blocks saves and newer replacement wins',async()=>{
 const {h,item,requests,saves}=setup()
 const first=h.upload(item,event());assert.equal(h.hasUploads.value,true)
 await h.save();assert.equal(saves.length,0)
 const second=h.upload(item,event());requests[1](result);await second
 requests[0]({...result,imageData:'data:image/png;base64,stale'});await first
 assert.equal(item.imageData,result.imageData);assert.equal(h.hasUploads.value,false)
})
for(const action of ['remove','logout','switchMode'])test(`upload ignored after ${action}`,async()=>{
 const {h,item,requests}=setup();const pending=h.upload(item,event())
 if(action==='remove')h.remove(item.itemId)
 else if(action==='logout')h.logout()
 else h.switchMode(item,{target:{value:'text'}})
 requests[0](result);await pending
 assert.equal(item.imageData,'data:image/png;base64,old')
})
test('invalid replacement retains old image but blocks accidental save',async()=>{
 const {h,item,requests}=setup();await h.upload(item,{target:{files:[{type:'image/png',size:2*1024*1024+1}],value:''}})
 assert.equal(requests.length,0);assert.equal(h.valid.value,false);assert.equal(item.imageData,'data:image/png;base64,old')
})
test('watch preview decodes high pixel first and rejects malformed images',()=>{
 const {h}=setup();const svg=decodeURIComponent(h.imagePreview(image))
 assert.match(svg,/<rect x="0" y="0" width="1" height="1" fill="#000000"\/>/)
 assert.match(svg,/<rect x="1" y="0" width="1" height="1" fill="#ffffff"\/>/)
 assert.match(svg,/<rect x="2" y="0" width="1" height="1" fill="#ff0000"\/>/)
 assert.equal(h.imagePreview({...image,rows:['z'.repeat(64)]}), '')
})
