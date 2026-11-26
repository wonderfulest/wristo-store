import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import vm from 'node:vm'
import { transformWithEsbuild } from 'vite'
const html=await readFile(new URL('../index.html',import.meta.url),'utf8')
const early=html.match(/<script>([\s\S]*?)<\/script>/)[1]
const ga=await readFile(new URL('../src/plugins/ga.ts',import.meta.url),'utf8')
const {code}=await transformWithEsbuild(ga.replace('(import.meta as any).env?.VITE_WRISTO_GA_MEASUREMENT_ID',"''").replace('export const','const')+';useGA({config:{globalProperties:{}}})','ga.ts',{loader:'ts'})
for(const [label,path,returnPath] of [
 ['scan','/utilities/link?q='+'a'.repeat(32),''],
 ['localized scan','/zh/utilities/link?q='+'a'.repeat(32),''],
 ['SSO callback','/auth/callback','/zh/utilities/link?q='+'a'.repeat(32)],
])test(`private setup disables analytics and referrer on ${label}`,()=>{
 const appended=[];const context=vm.createContext({URL,URLSearchParams,location:new URL('https://www.wristo.io'+path),sessionStorage:{getItem:()=>returnPath},window:{},document:{createElement:tag=>({tag}),head:{appendChild:el=>appended.push(el)}}})
 vm.runInContext(early,context);vm.runInContext(code,context)
 assert.equal(context.window.wristoPrivateSetup,true)
 assert.deepEqual(appended.map(e=>[e.tag,e.name,e.content]),[['meta','referrer','no-referrer']])
})
