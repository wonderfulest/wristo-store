// Compare a fresh, complete snapshot with the checked-in artwork notes.
// Only the work queue and contact sheets are written, outside the public build.
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import path from 'node:path'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { publicCatalog } from './public-catalog.mjs'
import { identity, prepareFaces, readNotes, heldProducts } from './editorial.mjs'

const dir = process.env.SEO_SNAPSHOT_DIR
assert(dir, 'Provide SEO_SNAPSHOT_DIR ending in /catalog')
const root = path.resolve(dir,'..')
const report = path.join(root,'report')
const load = async name => JSON.parse(await readFile(path.join(report,name), 'utf8'))
const [catalog, notes, expected, art, status] = await Promise.all([
  publicCatalog(), readNotes(), heldProducts(), load('art.json'), load('collection.json'),
])
assert.equal(catalog.length,status.faces)
assert.equal(status.errors.length,0,'Finish collection first')
const held = new Set(status.held.map(x=>x[0]))
const evidence = new Map(art.map(item => [item.id,item]))
assert.equal(evidence.size,catalog.length)
const { stale, missing } = prepareFaces(catalog, notes, evidence)
const byId = new Map(notes.map(line => [Number(line.split('|',1)[0]),line]))
const cards = new Map(catalog.map(row => [row.appId,row]))
const delta = new Set([...stale,...missing])
const ordered = [...cards.keys()].sort((a,b)=>a-b)
const audit = {
  checkedAt:status.finishedAt, candidates:ordered.length,
  missing, stale, removed:[...byId.keys()].filter(id => !cards.has(id)),
  newHolds:[...held].filter(id=>!expected.has(id)),
  checkForRelease:[...expected].filter(id=>cards.has(id) && !held.has(id)),
  held:[...held].sort((a,b)=>a-b), toReview:[],
}
for (let start = 0; start < ordered.length; start+=8) {
  await Promise.all(ordered.slice(start,start+8).map(async id=>{
    const item = evidence.get(id)
    assert(item?.file && item?.url, 'Missing design preview ' + id)
    assert.match(item.sha256,/^[a-f0-9]{64}$/)
    const binary = await readFile(item.file)
    // A cached thumbnail represents a content-addressed original. Its own
    // reduced bytes are not a valid digest of the original image.
    if (item.source === 'vision-v1') assert(item.url.includes(item.sha256), 'Run preview_evidence.py --recheck for ' + id)
    else assert.equal(createHash('sha256').update(binary).digest('hex'),item.sha256,String(id))
  }))
}
for (const id of ordered.filter(id=>delta.has(id))) {
  const card = cards.get(id), item = evidence.get(id)
  audit.toReview.push({
    id, name:card.name, designId:card.designId, fingerprint:identity(card), image:item.file,
    url:item.url, sha256:item.sha256, held:held.has(id), prior:byId.get(id) || null,
  })
}
await writeFile(path.join(report,'to-review.json'),JSON.stringify(audit,null,2)+'\n')
await writeFile(path.join(report,'held-candidate.txt'),audit.held.join('\n')+'\n')
console.log(ordered.length,'previews verified,',missing.length,'new,',stale.length,'changed,',
  audit.removed.length,'removed,',audit.newHolds.length,'newly held,',audit.checkForRelease.length,'to recheck for release')
const all = process.argv.includes('--all')
const selection = all ? ordered : audit.toReview.map(row => row.id)
const sheets = path.join(root,all ? 'sheets' : 'changes')
if (selection.length && !process.argv.includes('--no-sheets')) {
  await mkdir(sheets,{recursive:true})
  const browser = await chromium.launch()
  try {
    const page = await browser.newPage({viewport:{width:1536,height:1100}})
    for (let start=0;start<selection.length;start+=40) {
      const items = await Promise.all(selection.slice(start,start+40).map(async id=>{
        const file = evidence.get(id).file
        return {id,name:cards.get(id).name,src:'data:image/'+path.extname(file).slice(1)+';base64,'+await readFile(file,'base64')}
      }))
      await page.setContent('<style>*{margin:0;box-sizing:border-box}body{display:grid;grid-template-columns:repeat(8,192px);background:#e4e8e6;align-content:start}article{height:220px;text-align:center;background:#fafafa;border:1px solid #bcc9c4}img{display:block;margin:auto;width:187px;height:187px;object-fit:contain}p{font:13px/14px Helvetica;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}b{display:block;font:700 14px/15px Menlo;color:#013274}</style>')
      await page.evaluate(async rows=>{
        for (const {id,name,src} of rows) {
          const cell = document.createElement('article'), img = new Image()
          const code = document.createElement('b'), label = document.createElement('p')
          img.src = src
          code.textContent = String(id)
          label.textContent = name
          cell.append(img,code,label)
          document.body.append(cell)
        }
        await Promise.all([...document.images].map(img=>img.decode()))
      },items)
      await page.screenshot({path:path.join(sheets,(1+start/40)+'.jpg'),quality:92})
    }
  } finally { await browser.close() }
}
