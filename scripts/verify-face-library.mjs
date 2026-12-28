// Offline release audit. See SEO.md for the catalog, evidence and output paths.
import assert from 'node:assert/strict'
import { mkdir, readFile, writeFile, access } from 'node:fs/promises'
import path from 'node:path'
import { build } from 'esbuild'
import { browsePages, topicFor } from './browse.mjs'
import { publicCatalog } from './public-catalog.mjs'
import { readNotes, prepareFaces, heldProducts, draftComparisons, relatedFaces, collectionLinks, identity } from './editorial.mjs'

const loadJson = async file => JSON.parse(await readFile(file, 'utf8'))
const origin = 'https://www.wristo.io'
const pilot = process.argv.includes('--pilot')
const renderAll = process.argv.includes('--render-all')
const dir = process.env.SEO_SNAPSHOT_DIR
const out = process.env.SEO_REPORT_DIR
assert(dir, 'Use an offline catalog in SEO_SNAPSHOT_DIR')
assert(!pilot || !out, 'Pilot counts only. Do not overwrite the full export.')
const root = path.resolve(dir,'..')
const dist = path.resolve(process.env.SEO_DIST_DIR || 'dist')
const source = await build({
  stdin: {
    contents: [
      "export { faceLocales } from '../src/content/watch-faces/words.ts'",
      "export { productPreview } from './product-preview.ts'",
      "export { matchesFace, faceSection, localPath } from '../src/utils/editorial.ts'",
      "export { productSearch } from '../src/utils/productSearch.ts'",
      "export { localizeProduct } from '../src/utils/productLocalization.ts'",
      "export { galleryWithAlt } from '../src/utils/faceAlt.ts'",
      "export { createProductGalleryItems } from '../src/utils/productGallery.ts'",
    ].join('\n'),
    resolveDir: import.meta.dirname,
  }, bundle:true, write:false, format:'esm',
})
const { faceLocales, productPreview, matchesFace, faceSection, localPath, productSearch,
  localizeProduct, galleryWithAlt, createProductGalleryItems } = await import(
    'data:text/javascript;base64,' + Buffer.from(source.outputFiles[0].contents).toString('base64'))
const [catalog, notes, held, collections, evidence, status] = await Promise.all([
  publicCatalog(), readNotes(), heldProducts(), loadJson('src/content/collections.json'),
  loadJson(path.join(root,'report/art.json')), loadJson(path.join(root,'report/collection.json')),
])
const snapshot = new Map(catalog.map(row => [row.appId, row]))
const art = new Map(evidence.map(row => [row.id,row]))
const publishedCards = catalog.filter(x => !held.has(x.appId))
const checked = prepareFaces(catalog, notes, art)
const publicRows = prepareFaces(publishedCards, notes, art).faces
assert.equal(status.faces, catalog.length)
assert.equal(status.errors.length,0,'Resolve collection failures first')
assert.deepEqual(new Set(status.held.map(row => row[0])), held, 'Update held.txt from the verified publication checks')
assert.equal(art.size,catalog.length)
assert.equal(checked.stale.length,0,'Recheck changed design images before exporting')
if (!pilot) assert.equal(checked.missing.length,0,'Missing face observations')
const allPublic = new Set(publicRows.map(row => row.id))
const publicRecords = new Map()
const selections = collections.flatMap(c => c.products.map(p => p.appId))
const pages = new Set(['/collections', ...collections.map(c => '/collections/' + c.slug)])
const directory = browsePages(publicRows)
const directoryRoutes = new Set(directory.map(page => page.route))
const directoryDepths = new Map()
const topicCount = directory.filter(page => !page.index).length
let appShell
const sitemap = new Set()
if (pilot) {
  for (const f of relatedFaces(publicRows, selections)) {
    publicRecords.set(f.id, {...f,collections:collectionLinks(f,collections),topic:topicFor(f)})
  }
} else {
  appShell = await readFile(path.join(dist,'app.html'),'utf8')
  const shards = await Promise.all(Array.from({length:100},(_,i) =>
    loadJson(path.join(dist,'face-copy', String(i).padStart(2,'0') + '.json'))))
  for (const [suffix,shard] of shards.entries()) {
    for (const [id,record] of Object.entries(shard)) {
      assert.equal(Number(id),record.id)
      assert.equal(record.id % 100,suffix)
      assert.equal(new Set(record.related.map(p=>p.id)).size,3)
      assert(!publicRecords.has(record.id))
      assert(allPublic.has(record.id),'Unexpected face in build ' + id)
      publicRecords.set(record.id,record)
    }
  }
  assert.equal(publicRecords.size,allPublic.size)
  for (const face of publicRows) {
    const record = publicRecords.get(face.id)
    for (const key of Object.keys(face)) assert.deepEqual(record[key],face[key],key + ' changed on ' + face.id)
    assert.deepEqual(record.collections, collectionLinks(face,collections))
    assert.deepEqual(record.topic,topicFor(face))
  }
  const locs = async file => [...(await readFile(path.join(dist,file),'utf8')).matchAll(/<loc>([^<]+)<\/loc>/g)]
    .map(match => new URL(match[1].replaceAll('&amp;', '&')))
  const index = await locs('sitemap.xml')
  assert(index.length >= faceLocales.length + 1)
  for (const file of index) {
    assert.equal(file.origin,origin)
    for (const url of await locs(file.pathname.slice(1))) {
      assert.equal(url.origin,origin)
      assert(!sitemap.has(url.href),'Duplicate sitemap entry ' + url.href)
      sitemap.add(url.href)
      const id = url.pathname.match(/\/app\/(\d+)\/?$/)?.[1]
      if (id) assert(allPublic.has(Number(id)),'Unexpected sitemap product ' + id)
    }
  }
  for (const route of pages) {
    assert(sitemap.has(origin + route),route)
    const html = await readFile(path.join(dist,route,'index.html'),'utf8')
    assert(html.includes('CollectionPage') && html.includes('<h1>') && html.includes('rel="canonical" href="' + origin + route + '"'),route)
    const collection = collections.find(c => route === '/collections/'+c.slug)
    for (const {appId} of collection?.products || []) {
      assert(allPublic.has(appId) && html.includes('href="/app/' + appId + '"'),'Collection product ' + appId)
    }
  }
  // Inspect real links in the generated HTML. The index must work even without JS.
  const paths = html => [...html.matchAll(/<a\b[^>]*\bhref="(\/[^"]*)"/g)].map(match => match[1])
  const hub = await readFile(path.join(dist,'collections/index.html'),'utf8')
  const fromHub = paths(hub).filter(link => link.startsWith('/browse/'))
  assert.deepEqual(new Set(fromHub),new Set(directory.filter(p=>!p.index).map(p=>p.route)))
  const depth = new Map(fromHub.map(href => [href,1]))
  const titles = new Set(), descriptions = new Set()
  for (const page of directory) {
    const url = origin + page.route
    const html = await readFile(path.join(dist,page.route),'utf8')
    assert(sitemap.has(url) && html.includes('rel="canonical" href="'+url+'"'),url)
    assert(html.includes('<h1>') && !html.includes('type="module"'),url)
    const title = html.match(/<title>([^<]+)<\/title>/)?.[1]
    const snippet = html.match(/name="description" content="([^"]+)"/)?.[1]
    assert(title && !titles.has(title) && snippet && !descriptions.has(snippet),url)
    titles.add(title)
    descriptions.add(snippet)
    const links = paths(html)
    assert(depth.has(page.route),'Unreachable design directory ' + url)
    assert(links.includes('/collections#all-designs'),url)
    for (const sibling of page.siblings) {
      if (page.siblings.length > 1) assert(links.includes(sibling),sibling)
      if (!depth.has(sibling)) depth.set(sibling,depth.get(page.route)+1)
    }
    const products = links.filter(link => link.startsWith('/app/'))
    assert.deepEqual(products,page.items.map(x=>'/app/'+x.id),url)
    const schema = [...html.matchAll(/data-seo-jsonld="true">(.+?)<\/script>/g)]
      .map(match => JSON.parse(match[1])).find(obj=>obj['@type']==='CollectionPage')
    assert.equal(schema.url,url)
    assert.deepEqual(schema.mainEntity.itemListElement.map(x=>x.url),products.map(s=>origin+s))
    for (const item of page.items) {
      assert(allPublic.has(item.id) && !directoryDepths.has(item.id),String(item.id))
      directoryDepths.set(item.id,depth.get(page.route)+1)
    }
  }
  assert.equal(directoryDepths.size,allPublic.size)
  assert(Math.max(...directoryDepths.values()) <= 3)
  console.log('From the index:',topicCount,'topics,',directory.length,'pages,',directoryDepths.size,'faces in at most three clicks')
  assert.equal([...sitemap].filter(href => /\/app\/\d+\/?$/.test(href)).length,allPublic.size * faceLocales.length)
}

const details = new Map()
const cache = path.join(root,'report/verified-details.jsonl')
if (await access(cache).then(() => true, () => false)) {
  for (const line of (await readFile(cache,'utf8')).trim().split('\n')) {
    const row = JSON.parse(line)
    if (allPublic.has(row.appId)) details.set(row.appId,row)
  }
} else {
  const ids = [...allPublic]
  for (let i=0; i<ids.length; i+=12) {
    await Promise.all(ids.slice(i,i+12).map(async id => {
      details.set(id,await loadJson(path.join(root,'details',id+'.json')))
    }))
  }
}
assert.equal(details.size,allPublic.size)
const records = [...publicRecords.values()].sort((a,b)=>a.id-b.id)
const drafts = checked.faces.filter(x => held.has(x.id)).map(row => ({
  ...row, topic:topicFor(row), related:draftComparisons(row,publicRows), collections:collectionLinks(row,collections),
}))
const reachable = new Map(selections.filter(id=>publicRecords.has(id)).map(id=>[id,0]))
for (const [id, hops] of reachable) {
  for (const peer of publicRecords.get(id).related) {
    if (!reachable.has(peer.id)) reachable.set(peer.id,hops+1)
  }
}
if (!pilot) assert.equal(reachable.size,publicRecords.size,'Isolated comparison groups')
const maxHops = Math.max(0,...reachable.values())
console.log('From collections:',reachable.size,'products reached,',maxHops,'maximum comparison hops')
const incoming = new Set()
let sameSubject = 0
for (const row of records) {
  const card = snapshot.get(row.id), product = details.get(row.id)
  assert.equal(identity(card),identity(product), 'Search/detail mismatch ' + row.id)
  assert.equal(product.publiclyVisible,true, String(row.id))
  assert.equal(Number(product.isActive),1)
  assert(!product.isDeleted && product.storeVisibility !== 'HIDDEN')
  assert.equal(row.image,art.get(row.id).url)
  assert.match(art.get(row.id).sha256,/^[a-f0-9]{64}$/)
  if (row.related[0]?.motif === row.motif) sameSubject++
  for (const peer of row.related) {
    const other = publicRecords.get(peer.id)
    assert(other && peer.id !== row.id,'Invalid related product on ' + row.id)
    assert.equal(peer.image,other.image)
    assert.equal(peer.name,other.name)
    assert.equal(peer.lead,other.lead)
    assert.equal(peer.zh,other.zh)
    incoming.add(peer.id)
  }
}
assert.equal(incoming.size, allPublic.size, 'Products with no incoming comparison')
const summary = {
  checkedAt:status.finishedAt, pilot, catalog:catalog.length, reviewed:checked.faces.length,
  public:records.length, drafts:drafts.length, locales:faceLocales.length, incoming:incoming.size,
  directoryTopics:topicCount, directoryPages:directory.length, reachedFromDirectory:directoryDepths.size,
  directoryClicks:Object.fromEntries([2,3].map(n=>[n,[...directoryDepths.values()].filter(x=>x===n).length])),
  reachableFromCollections:reachable.size, maxHops, sameSubject, collections:collections.length, featured:new Set(collections.flatMap(c=>c.products.map(x=>x.appId))).size,
  missingStore:records.filter(x=>!details.get(x.id).garminStoreUrl).length,
  withoutDevices:records.filter(x=>!details.get(x.id).devices.length).length,
  sitemaps:sitemap.size, rendered:0, languages:{},
}
console.log('Checking',records.length,'public faces and',drafts.length,'drafts for',faceLocales.length,'languages')
if (out) await Promise.all(['public','drafts'].map(folder=>mkdir(path.join(out,folder),{recursive:true})))
const htmlText = value => value.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;')
  .replaceAll('>','&gt;').replaceAll("'",'&#39;')
const csv = values => values.map(item => {
  const value = String(item ?? '')
  return '"' + (/^(?:[\t\r\n]|\s*[=+\-@])/.test(value) ? "'" : '') + value.replaceAll('"','""') + '"'
}).join(',') + '\r\n'
const uniqueErrors = []
const csvHeader = csv(['appId','status','name','canonical','title','metaDescription','description','features','scenarios',
  'mainImageAlt','galleryAlt','questions','relatedIds','internalLinks','evidenceSHA256'])
async function checkResponse(product,record,copy,search,gallery) {
  const id = record.id
  const actual = await productPreview(new Request(origin + search.path), async url => {
    const route = new URL(url).pathname
    if (route === '/app.html') return new Response(appShell)
    if (route === '/face-copy/'+String(id%100).padStart(2,'0')+'.json') return Response.json({[id]:record})
    assert.equal(route,'/api/public/products/app/' + id)
    return Response.json({data:product})
  })
  assert(actual?.ok,search.path)
  const html = await actual.text()
  const has = fragment => assert(html.includes(fragment),search.path + ' missing ' + fragment.slice(0,110))
  has('<title>'+htmlText(copy.title)+'</title>')
  has('name="description" content="'+htmlText(copy.description)+'"')
  has('rel="canonical" href="'+origin+search.path+'"')
  has('<h1>'+htmlText(copy.name)+'</h1><p>'+htmlText(copy.body)+'</p>')
  assert.equal((html.match(/<h1>/g)||[]).length,1)
  assert.equal((html.match(/rel="alternate"/g)||[]).length,faceLocales.length+1)
  for (const {lang,href} of copy.section.alternates) has('hreflang="' + lang + '" href="' + origin + href + '"')
  for (const {question,answer} of copy.section.questions) has('<summary>'+htmlText(question)+'</summary><p>'+htmlText(answer)+'</p>')
  for (const {href} of [...copy.section.related,...copy.section.links]) has('href="'+htmlText(href)+'"')
  for (const image of gallery) has('alt="'+htmlText(image.alt)+'"')
  const schemas = [...html.matchAll(/data-seo-jsonld="true">(.+?)<\/script>/g)].map(match => JSON.parse(match[1]))
  assert.deepEqual(schemas,JSON.parse(JSON.stringify(search.jsonLd)),search.path)
  summary.rendered++
}

for (const locale of faceLocales) {
  const queue = { public:[], drafts:[] }
  const sheet = locale === 'en' ? 'english.csv' : locale === 'zh' ? 'zh.csv' : null
  const table = { public:[csvHeader], drafts:[csvHeader] }
  const counts = { pages:0, draftPages:0, mainAlts:0, galleryAlts:0, renderedGalleryAlts:0, comparisons:0, questions:0, longTitles:0, longSnippets:0 }
  const columns = Object.fromEntries(['title','description','body','alt','bodyWithoutName','descriptionWithoutName'].map(key=>[key,new Map()]))
  for (const record of [...records,...drafts]) {
    const {id} = record
    const draft = held.has(id)
    const product = draft ? {...snapshot.get(id), publiclyVisible:false, devices:[], productImages:[]} : details.get(id)
    const copy = draft ? faceSection(record,locale,product) : matchesFace(record,product,locale)
    assert(copy?.section, 'Missing or stale copy ' + locale + ' ' + id)
    const section = copy.section
    assert.equal(section.locale,locale)
    const page = localPath(locale,'/app/'+id)
    const search = productSearch(localizeProduct(product,locale),page,origin,copy)
    const rawPhotos = galleryWithAlt(product.productImages || [],copy)
    for (const image of rawPhotos) assert(image.altText?.trim(), 'Missing gallery alt ' + id)
    const gallery = createProductGalleryItems(rawPhotos,search.image,section.alt)
      .map(item=>({ url:item.url, alt:item.alt, primary:item.kind === 'fixed' }))
    assert(gallery.length > 0 && gallery.every(item=>item.alt.trim() && /^https:\/\//.test(item.url)),page)
    assert.equal(gallery[0].alt, section.alt)
    assert.equal(new Set(section.related.map(r=>r.href)).size,3)
    assert(section.features.length >= 2 && section.scenes.length >= 1 && section.questions.length >= 2,page)
    for (const entry of section.related) {
      const target = Number(entry.href.split('/').pop())
      assert(target!==id && allPublic.has(target),entry.href)
      assert.equal(entry.href,localPath(locale,'/app/'+target))
    }
    for (const entry of section.links) {
      assert(pages.has(entry.href) || directoryRoutes.has(entry.href) || entry.href === localPath(locale,'/support'),entry.href)
    }
    if (draft) {
      assert(!matchesFace(record,product,locale))
      assert(search.noindex && !search.alternates && !search.jsonLd.length)
      counts.draftPages++
    } else {
      assert.equal(search.path,page)
      if (!pilot) assert(sitemap.has(origin + page),'No sitemap entry for '+page)
      for (const lang of [...faceLocales,'x-default']) {
        const href = localPath(lang==='x-default'?'en':lang,'/app/'+id)
        assert(search.alternates.some(alt=>alt.lang===lang && alt.href===href),page + ' ' + lang)
      }
      assert(!search.noindex && search.jsonLd.length===3,page)
      const [schema,breadcrumb,faq] = search.jsonLd
      assert.equal(schema.sku,String(id))
      assert.equal(schema.url,origin+page)
      assert.equal(schema.description,copy.description)
      assert.equal(schema.name,copy.name)
      assert.equal(schema.image,search.image)
      assert.equal(breadcrumb.itemListElement.at(-1).item,origin+page)
      assert.equal(faq.mainEntity.length,section.questions.length)
      assert.equal(faq.inLanguage,locale)
      assert.equal(schema.isRelatedTo.length,section.related.length)
      if (!pilot && (renderAll || counts.pages === 0)) await checkResponse(product,record,copy,search,gallery)
      counts.pages++
      counts.mainAlts++
      counts.galleryAlts += rawPhotos.length
      counts.renderedGalleryAlts += gallery.length-1
      counts.comparisons += section.related.length
      counts.questions += section.questions.length
      if (copy.title.length > 70) counts.longTitles++
      if (copy.description.length > 160) counts.longSnippets++
    }
    for (const key of Object.keys(columns)) {
      const text = (key === 'alt' ? section.alt
        : key.endsWith('WithoutName') ? copy[key.slice(0,-'WithoutName'.length)].replaceAll(copy.name,'')
        : copy[key])?.trim()
      assert(text && !/undefined|\[object Object\]|\{\w+\}/.test(text),key+' on '+page)
      const normalized = text.normalize('NFKC').toLowerCase().replace(/\s+/g,' ')
      const first = columns[key].get(normalized)
      if (first) uniqueErrors.push([locale,key,first,id])
      columns[key].set(normalized,id)
    }
    if (!out) continue
    const canonical = draft ? null : origin+page
    const evidenceHash = art.get(id).sha256
    const item = {
      appId:id, designId:record.designId, status:draft?'withheld':'public', locale, canonical,
      installation:draft ? null : { connectIQ:product.garminStoreUrl || null, modelCount:product.devices.length },
      name:copy.name, title:copy.title, metaDescription:copy.description, description:copy.body,
      motif:record.motif, topic:record.topic, fields:record.marks, layout:record.clock,
      features:section.features, useCases:section.scenes, imageAlt:section.alt, images:gallery,
      faq:section.questions, related:section.related, internalLinks:section.links,
      hreflang:search.alternates || [], structuredData:search.jsonLd,
      designPreview:record.image, evidenceSHA256:evidenceHash,
    }
    queue[draft?'drafts':'public'].push(JSON.stringify(item))
    if (sheet) table[draft?'drafts':'public'].push(csv([
      id,item.status,copy.name,canonical,copy.title,copy.description,copy.body,
      section.features.map(x=>x.text).join(' / '),section.scenes.join(' '),section.alt,
      gallery.slice(1).map(x=>x.alt).join(' / '),section.questions.map(x=>x.question+' '+x.answer).join(' '),
      record.related.map(x=>x.id).join(' '),section.links.map(x=>x.href).join(' '),evidenceHash,
    ]))
  }
  summary.languages[locale] = counts
  if (out) {
    for (const [key,lines] of Object.entries(queue)) {
      if (sheet) await writeFile(path.join(out,key==='public'?'':'drafts',sheet),'\uFEFF'+table[key].join(''))
      await writeFile(path.join(out,key,locale+'.jsonl'),lines.join('\n')+'\n')
    }
  }
  console.log(locale,counts.pages,'public,',counts.draftPages,'drafts,',counts.galleryAlts,'gallery alts')
}
summary.duplicates = uniqueErrors.length
if (out) {
  const gaps = [csv(['appId', 'name', 'connectIqMissing','deviceListMissing','canonical'])]
  for (const face of records) {
    const info = details.get(face.id)
    if (!info.garminStoreUrl || !info.devices.length) gaps.push(csv([
      face.id,face.name,!info.garminStoreUrl,!info.devices.length,origin+'/app/'+face.id,
    ]))
  }
  await writeFile(path.join(out,'installation-checks.csv'),'\uFEFF'+gaps.join(''))
  await writeFile(path.join(out,'collections.json'),JSON.stringify(collections,null,2)+'\n')
  await writeFile(path.join(out,'directory.json'),JSON.stringify(directory.map(p=>({
    path:p.route, title:p.title, description:p.description, intro:p.topic.intro, slug:p.topic.slug, label:p.topic.label,
    siblings:p.siblings, appIds:p.items.map(item=>item.id),
  })),null,2)+'\n')
  await writeFile(path.join(out,'summary.json'),JSON.stringify(summary,null,2)+'\n')
  await writeFile(path.join(out,'duplicates.json'),JSON.stringify(uniqueErrors,null,2)+'\n')
}
if (uniqueErrors.length) {
  console.error(JSON.stringify(uniqueErrors.slice(0,20)))
  throw Error(uniqueErrors.length+' duplicated localized fields')
}
console.log(summary.rendered,'HTML renders verified,',incoming.size,'products with inbound links,',sameSubject,'first picks sharing a subject')
