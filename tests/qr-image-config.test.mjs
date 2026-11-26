import assert from 'node:assert/strict'
import test from 'node:test'
import { readFile } from 'node:fs/promises'
import { transformWithEsbuild } from 'vite'
import { ref, computed, nextTick } from 'vue'

const source = (await readFile(new URL('../src/views/utilities/QrConfiguration.vue', import.meta.url), 'utf8')).split('<script setup lang="ts">')[1].split('</script>')[0].replace(/^import .*$/gm, '')
const { code } = await transformWithEsbuild(`export function harness(deps:any) {const {ref,computed,nextTick,uploadQrImage,saveQrCodes,getQrCodes}=deps;const watch=()=>{},onBeforeUnmount=()=>{},useUserStore=()=>({userInfo:{}}),useLocaleStore=()=>({currentLocale:'en'});${source};return {restoreGuest,guestImage,pick,activeId,activeItem,cancelEdit,reviewLatest,conflict,load,saved,items,modes,loaded,uploading,uploadErrors,valid,hasUploads,upload,remove,switchMode,payload,save,imagePreview,logout:()=>generation++}}`, 'qr-config.ts', {loader:'ts',format:'esm'})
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

test('high quality preview decodes runs and rejects truncated or overflowing images',()=>{
 const {h}=setup();const runs=[];let left=308*308
 while(left){const n=Math.min(271,left);if(n<=15)runs.push(((n-1)<<4)|2);else runs.push(0xf2,n-16);left-=n}
 const hd={size:308,encoding:'rle4',palette:[0xffffff,0,0x00aa77,...Array.from({length:13},(_,i)=>i+1)],data:Buffer.from(runs).toString('base64')}
 const svg=decodeURIComponent(h.imagePreview(hd))
 assert.match(svg,/viewBox="0 0 308 308"/)
 assert.match(svg,/fill="#00aa77"/)
 assert.equal(h.imagePreview({...hd,data:'AAI='}),'')
 assert.equal(h.imagePreview({...hd,size:128}),'')
 assert.equal(h.imagePreview({...hd,data:Buffer.from([255,99]).toString('base64')}),'')
})

test('image-first upload creates a named image slot without an empty form',async()=>{
 const {h,requests}=setup();h.items.value=[]
 const pending=h.pick({type:'image/png',size:100})
 assert.equal(h.items.value.length,1);assert.equal(h.items.value[0].label,'My QR code')
 assert.equal(h.modes.value['qr-1'],'image');assert.equal(h.activeId.value,'qr-1')
 requests[0](result);await pending;assert.equal(h.valid.value,true)
 h.cancelEdit();assert.equal(h.items.value.length,0);assert.equal(h.activeId.value,'')
})
test('full account and invalid file never create a fourth or empty draft',async()=>{
 const {h,requests}=setup();h.items.value=[1,2,3].map(i=>({itemId:`qr-${i}`,label:'Saved',content:'x'}))
 await h.pick({type:'image/png',size:100});assert.equal(h.items.value.length,3);assert.equal(requests.length,0)
 h.items.value=[];await h.pick({type:'image/gif',size:100});assert.equal(h.items.value.length,0);assert.equal(requests.length,0)
})
test('conflict reload keeps both local draft and visible latest saved version',async()=>{
 const h=harness({ref,computed,nextTick,getQrCodes:async()=>({revision:2,items:[{itemId:'qr-1',label:'Remote',content:'remote'}]})})
 h.loaded.value=true;h.items.value=[{itemId:'qr-1',label:'Local',content:'local'}];h.conflict.value=true
 await h.load(true)
 assert.equal(h.items.value[0].label,'Local');assert.equal(h.saved.value.items[0].label,'Remote')
 assert.equal(h.reviewLatest.value,true);assert.equal(h.conflict.value,false)
})

test('login restores a full-account image draft without discarding it',async()=>{
 const {h}=setup();const draft='data:image/png;base64,cHJlc2VydmVk';let removed=false
 globalThis.sessionStorage={getItem:()=>draft,removeItem:()=>{removed=true}}
 try{h.items.value=[1,2,3].map(i=>({itemId:`qr-${i}`,label:'Saved',content:'x'}));await h.restoreGuest();assert.equal(h.guestImage.value,draft);assert.equal(removed,false);assert.equal(h.items.value.length,3)}finally{delete globalThis.sessionStorage}
})
