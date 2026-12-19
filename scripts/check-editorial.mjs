import { readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { build } from 'esbuild'
import { publicCatalog } from './public-catalog.mjs'
const bundle = await build({entryPoints:['scripts/product-preview.ts'], bundle:true,write:false,format:'esm'})
const { productPreview } = await import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].contents).toString('base64'))
const shell = await readFile('dist/app.html','utf8')
const shards = new Map()
const titles = new Set(), descriptions = new Set()
for (const face of await publicCatalog()) {
  const id = String(face.appId)
  const key = id.slice(-2)
  if (!shards.has(key)) shards.set(key, JSON.parse(await readFile('dist/face-copy/'+key+'.json','utf8')))
  const copy = shards.get(key)[id]
  assert(copy && copy.name===face.name.trim() && copy.image===face.garminImageUrl, id)
  assert(!titles.has(copy.title) && !descriptions.has(copy.description),id)
  titles.add(copy.title)
  descriptions.add(copy.description)
  const response = await productPreview(new Request('https://www.wristo.io/app/'+id), async url => {
    const path = new URL(url).pathname
    if (path==='/app.html') return new Response(shell)
    if (path==='/face-copy/'+key+'.json') return Response.json({[id]:copy})
    assert.equal(path,'/api/public/products/app/'+id)
    return Response.json({data:face})
  })
  const html = await response.text()
  const schema = JSON.parse(html.match(/data-seo-jsonld="true">(.+?)<\/script>/)[1])
  assert.equal(schema.description, copy.description,id)
  assert(html.includes('<div id="app"><h1>'),id)
  assert.equal(schema.sku,id)
}
console.log(titles.size,'unique Wristo editorial previews passed')
