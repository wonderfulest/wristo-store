import { readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { build } from 'esbuild'
import { publicCatalog } from './public-catalog.mjs'
import { heldProducts } from './editorial.mjs'

const snapshotOnly = process.argv.includes('--snapshot-only')
if (snapshotOnly && !process.env.WRISTO_SEO_COPY) throw Error('--snapshot-only requires WRISTO_SEO_COPY')
const expected = snapshotOnly ? JSON.parse(await readFile(process.env.WRISTO_SEO_COPY, 'utf8')) : undefined
if (snapshotOnly) assert(expected && Object.keys(expected).length, 'Empty English snapshot')
const bundle = await build({
  stdin: {
    contents: `export { productPreview } from './product-preview.ts'
               export { matchesFace } from '../src/utils/editorial.ts'`,
    resolveDir: import.meta.dirname,
  },
  bundle: true, write: false, format: 'esm',
})
const { productPreview, matchesFace } = await import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].contents).toString('base64'))
const escapeHtml = value => value.replaceAll('&', '&amp;').replaceAll('"', '&quot;')
  .replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll("'", '&#39;')
const shell = await readFile('dist/app.html', 'utf8')
const held = await heldProducts()
const catalog = new Map((await publicCatalog()).filter(x => !held.has(x.appId)).map(x => [String(x.appId), x]))
const shards = await Promise.all(Array.from({ length: 100 }, async (_, i) => {
  const raw = await readFile('dist/face-copy/' + String(i).padStart(2, '0') + '.json', 'utf8')
  const records = JSON.parse(raw)
  assert(records && typeof records === 'object' && !Array.isArray(records), 'Invalid shard ' + i)
  for (const id of Object.keys(records)) {
    assert(catalog.has(id) && Number(id) % 100 === i, 'Unexpected or misplaced record ' + id)
  }
  return { raw, records }
}))
const titles = new Set(), descriptions = new Set()
for (const id of snapshotOnly ? Object.keys(expected) : catalog.keys()) {
  const face = catalog.get(id)
  assert(face, 'Missing public product ' + id)
  const key = id.slice(-2).padStart(2, '0')
  const { raw, records } = shards[Number(key)]
  const copy = matchesFace(records[id], face)
  assert(copy, 'Missing or stale English content ' + id)
  if (snapshotOnly) {
    for (const field of ['id', 'name', 'image', 'title', 'description', 'body']) {
      assert.equal(copy[field], expected[id][field], id + ' ' + field)
    }
    if (expected[id].designId) assert.equal(records[id].designId, expected[id].designId, id)
  }
  assert(!titles.has(copy.title) && !descriptions.has(copy.description), 'Duplicate metadata ' + id)
  titles.add(copy.title)
  descriptions.add(copy.description)
  const response = await productPreview(new Request('https://www.wristo.io/app/' + id), async url => {
    const path = new URL(url).pathname
    if (path === '/app.html') return new Response(shell)
    if (path === '/face-copy/' + key + '.json') return new Response(raw, { headers: { 'Content-Type': 'application/json' } })
    assert.equal(path, '/api/public/products/app/' + id)
    return Response.json({ data: face })
  })
  assert(response?.ok, id)
  const html = await response.text()
  const schema = [...html.matchAll(/data-seo-jsonld="true">(.+?)<\/script>/g)]
    .map(match => JSON.parse(match[1])).find(item => item['@type'] === 'Product')
  assert.equal(schema?.description, copy.description, id)
  assert.equal(schema?.sku, id)
  assert(html.includes('<title>' + escapeHtml(copy.title) + '</title>'), id)
  assert(html.includes('name="description" content="' + escapeHtml(copy.description) + '"'), id)
  assert(html.includes('<h1>' + escapeHtml(copy.name) + '</h1>'), id)
  assert(html.includes('<p>' + escapeHtml(copy.body) + '</p>'), id)
}
console.log(titles.size, 'unique Wristo editorial previews passed', snapshotOnly ? '(snapshot only)' : '(full catalog)')
