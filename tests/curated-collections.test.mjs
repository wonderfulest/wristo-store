import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
const read = file => readFile(new URL('../' + file, import.meta.url), 'utf8')
const collections = JSON.parse(await read('src/content/collections.json'))
test('each collection has its own selection guide, question and distinct products', () => {
  for (const topic of ['minimalist','running','amoled','analog','large-numbers','data-rich','outdoor']) {
    assert.ok(collections.some(c=>c.slug.includes(topic)))
  }
  assert.equal(new Set(collections.map(c=>c.slug)).size, collections.length)
  for (const c of collections) {
    assert.match(c.slug, /^[a-z0-9-]+$/)
    assert.ok(c.guide.length > 100 && c.question.endsWith('?') && c.answer.length > 60)
    assert.ok(c.products.length >= 6)
    assert.equal(new Set(c.products.map(p => p.appId)).size, c.products.length)
    for (const p of c.products) {
      assert.match(p.garminStoreUrl, /^https:\/\/apps\.garmin\.com\/(?:[a-z]{2}-[A-Z]{2}\/)?apps\/[a-f0-9-]+$/)
      assert.match(p.image, /^https:\/\/cdn\.wristo\.io\//)
      assert.ok(p.reason.length >= 60)
    }
  }
})

test('the collection index, static sitemap and footer lead to the selections', async () => {
  const html = await read('dist/collections/index.html')
  const footer = await read('src/components/Footer.vue')
  assert.ok(footer.includes('href="/collections"'))
  assert.match(html, /<h1>Garmin Watch Face Collections<\/h1>/)
  assert.ok(html.includes('CollectionPage'))
  for(const c of collections) assert.ok(html.includes('href="/collections/' + c.slug + '"'))
  assert.ok((await read('dist/sitemap.xml')).includes('/sitemap-pages.xml'))
})

for (const c of collections) test('built ' + c.slug + ' has visible products, canonical and structured data', async () => {
  const html = await read('dist/collections/' + c.slug + '/index.html')
  assert.ok(html.includes('<title>' + c.title + ' | Wristo</title>'))
  assert.ok(html.includes('href="https://www.wristo.io/collections/' + c.slug + '"'))
  assert.match(html, /name="robots" content="index, follow"/)
  assert.equal(html.match(/<h1>/g).length, 1)
  const [page,trail,faq] = [...html.matchAll(/data-seo-jsonld="true">(.+?)<\/script>/g)].map(m=>JSON.parse(m[1]))
  assert.equal(page['@type'], 'CollectionPage')
  assert.equal(trail['@type'], 'BreadcrumbList')
  assert.equal(faq.mainEntity[0].name, c.question)
  assert.deepEqual(page.mainEntity.itemListElement.map(x=>x.url),c.products.map(p=>'https://www.wristo.io/app/'+p.appId))
  for (const p of c.products) assert.ok(html.includes('href="/app/' + p.appId + '"'))
  assert.ok(!html.includes('utm_source='))
  const sitemap = await read('dist/sitemap-pages.xml')
  assert.ok(sitemap.includes('<loc>https://www.wristo.io/collections/' + c.slug + '</loc>'))
  assert.doesNotMatch(sitemap,/localhost|\/en\/collections\//)
})
