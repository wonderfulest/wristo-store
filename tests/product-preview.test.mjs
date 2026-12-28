import { execFileSync } from 'node:child_process'
import { createRequire } from 'node:module'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'
import { build } from 'esbuild'

test('middleware imports resolve under NodeNext before bundling', () => {
  const tsc = createRequire(import.meta.url).resolve('typescript/bin/tsc')
  execFileSync(process.execPath, [
    tsc, '--noEmit', '--module', 'NodeNext', '--moduleResolution', 'NodeNext',
    '--target', 'ES2022', '--skipLibCheck', 'middleware.ts',
  ], { cwd: new URL('../', import.meta.url), stdio: 'inherit' })
})

const bundled = await build({ entryPoints: ['middleware.ts'], bundle: true, write: false,
  platform: 'node', format: 'esm', external: ['@vercel/functions'] })
// Bundle the renderer separately so tests never call the network.
const module = await build({ entryPoints: ['scripts/product-preview.ts'], bundle: true, write: false, format: 'esm' })
const { productPreview } = await import('data:text/javascript;base64,' + Buffer.from(module.outputFiles[0].contents).toString('base64'))
const shell = await readFile(new URL('../index.html', import.meta.url), 'utf8')
const product = { appId: 42, name: 'Ice & "Fire"', rawImageUrl: 'https://cdn.wristo.io/42.png',
  description: '## Features\nUnlock price: $2\n<p>A **digital** dial with a mountain skyline.</p>' }

function preview(data, path = '/app/42?ref=private', method = 'GET') {
  return productPreview(new Request('https://www.wristo.io' + path, { method }), async url => {
    if (String(url) === 'https://www.wristo.io/app.html') return new Response(shell)
    if (String(url) !== 'https://api.wristo.io/api/public/products/app/42?populate=image,devices') throw Error('unexpected request')
    return Response.json({ data })
  })
}

test('first HTML has one escaped card per network and preserves the SPA', async () => {
  assert.match(bundled.outputFiles[0].text, /productPreview/)
  const html = await (await preview(product)).text()
  for (const key of ['og', 'twitter']) {
    assert.equal(html.split(key + ':title"').length, 2)
    assert.ok(html.includes(key + ':title" content="Ice &amp; &quot;Fire&quot; Garmin Watch Face | Wristo"'))
    assert.ok(html.includes(key + ':description" content="A digital dial with a mountain skyline."'))
    assert.ok(html.includes(key + ':image" content="https://cdn.wristo.io/42.png"'))
  }
  assert.ok(html.includes('property="og:url" content="https://www.wristo.io/app/42"'))
  assert.ok(html.includes('id="app"'))
  assert.doesNotMatch(html, /ref=private|wristo-og-cover|Unlock price/)
})

test('localized links use the correct canonical and safe product fallback', async () => {
  const html = await (await preview({ ...product, name: 'Misty Stag', rawImageUrl: 'javascript:bad',
    description: '## PawDan Pet Watch Face\nPawDan is a cute pet-style watch face made for everyday Garmin wear.',
    tags: [{name:'Forest', status:1}], fallbackImageUrl: 'https://cdn.wristo.io/stag.png' }, '/de/app/42/')).text()
  assert.match(html, /Misty Stag for Garmin — Forest/)
  assert.match(html, /stag\.png/)
  assert.ok(html.includes('href="https://www.wristo.io/de/app/42"'))
  assert.doesNotMatch(html, /PawDan|javascript:bad/)
})

test('bad IDs, private products, unrelated routes and outages fall through', async () => {
  for (const data of [null, {...product, appId:43}, {...product, publiclyVisible:false}, {...product, isDeleted:true}])
    assert.equal(await preview(data), undefined)
  for (const path of ['/app/0', '/app/abc', '/account/app/42', '/app/42/settings'])
    assert.equal(await preview(product, path), undefined)
  assert.equal(await productPreview(new Request('https://www.wristo.io/app/42'), async () => { throw Error() }), undefined)
  assert.equal((await preview(product, '/app/42', 'HEAD')).body, null)
})

test('neutral fallback gets a single canonical and safe product data', async () => {
  const neutral = shell.replace(/<link rel="canonical"[^>]*>|<meta property="og:url"[^>]*>/g, '')
  const response = await productPreview(new Request('https://www.wristo.io/app/42?utm_source=garminface'),
    async url => String(url).endsWith('/app.html') ? new Response(neutral)
      : Response.json({ data: { ...product, name: 'Ice </script>', price: 1 } }))
  const html = await response.text()
  assert.equal(html.match(/rel="canonical"/g).length, 1)
  const schema = JSON.parse(html.match(/data-seo-jsonld="true">(.+?)<\/script>/)[1])
  assert.equal(schema.url, 'https://www.wristo.io/app/42')
  assert.equal(schema.offers.price, '1.99')
  assert.equal(schema.name, 'Ice </script>')
})

test('long product snippets preserve whole English words and unspaced text', async () => {
  const start = 'Mountain dial '.repeat(10)
  for (const [description, expected] of [
    [start + 'customizationoptions available', start.trimEnd() + '…'],
    ['山'.repeat(160), '山'.repeat(154) + '…'],
  ]) {
    const html = await (await preview({ ...product, description })).text()
    assert.ok(html.includes('og:description" content="' + expected + '"'))
  }
})

test('English editorial is visible in first HTML and ignored after image or locale changes', async () => {
  const face = {...product, garminImageUrl:'https://cdn.wristo.io/42.png'}
  const row = { id:42, name:face.name, image:face.garminImageUrl, title:'Ice & Fire guide', description:'Ice and Fire preview', body:'Light <dark> & details' }
  const render = (path, copy) => productPreview(new Request('https://www.wristo.io'+path), async url => {
    if (String(url).endsWith('/app.html')) return new Response(shell)
    if (String(url).endsWith('/face-copy/42.json')) return Response.json({42:copy})
    return Response.json({data:face})
  }).then(res=>res.text())
  const page = await render('/app/42',row)
  assert.ok(page.includes('<title>Ice &amp; Fire guide</title>'))
  assert.ok(page.includes('<p>Light &lt;dark&gt; &amp; details</p>'))
  assert.ok(page.includes('"description":"Ice and Fire preview"'))
  for (const html of [await render('/app/42',{...row,image:'old'}),await render('/de/app/42',row)]) {
    assert.ok(!html.includes('Ice and Fire preview'))
  }
})
const review = { id: 42, designId:'ice', name: product.name, image: product.rawImageUrl,
  clock: 'sl', motif: 'mountain', colors: 'wkr', marks:'dhs',
  lead: 'A bright snow line separates the red clock from the dark ridge below.',
  related:[{id: 43, name:'Summit <Fall>', image: product.rawImageUrl, clock:'t', motif:'mountain', colors:'wn',
    lead:'Navy mountains rise toward a white clock.'}] }
const current = { ...product, designId: review.designId, garminImageUrl: review.image, price: 2.99, publiclyVisible: true,
  devices:[{deviceId:'fr965',displayName:'Forerunner® 965'}] }
function renderFace(locale, face = current, record = review) {
  const prefix = locale ? '/' + locale : ''
  return productPreview(new Request('https://www.wristo.io' + prefix + '/app/42?private=1'), async url => {
    if (String(url).endsWith('/app.html')) return new Response(shell)
    if (String(url).endsWith('/face-copy/42.json')) return Response.json({42:record})
    return Response.json({data:face})
  })
}
test('all store languages have self-canonical, reciprocal previews and matching product, breadcrumb and FAQ data', async () => {
  const source = await readFile('src/store/locale.ts','utf8')
  const locales = [...source.match(/SUPPORTED_LOCALES\s*=\s*\[([\s\S]+?)\]/)[1].matchAll(/'([^']+)'/g)].map(m=>m[1])
  const titles = new Set(), bodies = new Set()
  for (const lang of locales) {
    const prefix = lang === 'en' ? '' : '/' + lang
    const response = await renderFace(lang)
    assert.equal(response.headers.get('content-language'), lang)
    const html = await response.text()
    const canonical = 'https://www.wristo.io' + prefix + '/app/42'
    assert.ok(html.includes('rel="canonical" href="' + canonical + '"'))
    assert.equal(html.match(/rel="alternate"/g).length, locales.length + 1)
    assert.ok(html.includes('hreflang="' + lang + '" href="' + canonical + '"'))
    assert.ok(html.includes('hreflang="x-default" href="https://www.wristo.io/app/42"'))
    assert.ok(html.includes('href="' + prefix + '/app/43"'))
    assert.match(html, /Forerunner 965/)
    assert.match(html, /og:image:alt/)
    assert.doesNotMatch(html, /<Fall>|private=1|undefined|\[object Object\]/)
    const schemas = [...html.matchAll(/data-seo-jsonld="true">(.+?)<\/script>/g)].map(m=>JSON.parse(m[1]))
    const [item,breadcrumb,faq] = schemas
    assert.equal(item.url, canonical)
    assert.equal(item.offers.price, '2.99')
    assert.equal(item.isRelatedTo[0]['@id'], canonical.slice(0,-2) + '43#product')
    assert.equal(breadcrumb['@type'], 'BreadcrumbList')
    assert.equal(faq.mainEntity.length, 3)
    assert.equal(html.match(/<details>/g).length, 3)
    assert.equal(faq.inLanguage,lang)
    titles.add(html.match(/<title>(.*?)<\/title>/)[1])
    bodies.add(html.match(/<h1>.*?<\/h1><p>(.*?)<\/p>/)[1])
  }
  assert.equal(titles.size, locales.length)
  assert.equal(bodies.size, locales.length)
  assert.equal(await (await renderFace('')).text(), await (await renderFace('en')).text())
})

test('a changed design, unavailable model list and an inactive item fail safely', async () => {
  const changed = await (await renderFace('de', {...current, designId:'other'})).text()
  assert.doesNotMatch(changed,/FAQPage|hreflang|Summit/)
  const none = await (await renderFace('', {...current, devices:[]})).text()
  assert.ok(none.includes('Compatibility is unconfirmed'))
  assert.doesNotMatch(none,/Forerunner 965/)
  for (const flag of [{isActive:0},{isActive:false},{storeVisibility:'HIDDEN'},{gameKey:'game'}]) {
    assert.equal(await renderFace('fr', {...current,...flag}), undefined)
  }
})

test('the first HTML names preview roles without turning a mockup into device support', async () => {
  const productImages = ['hero_venu3s.png','single-device-tilted.png','data-fields-marked.png','screen-2.png','other.jpg','custom.jpg','hidden.jpg']
    .map((fileName,id) => ({ id, fileName, imageUrl:'https://cdn.wristo.io/' + fileName,
      isActive: id === 6 ? 0 : 1, altText: id === 5 ? 'Owner <caption>' : null }))
  const html = await (await renderFace('zh', {...current,productImages}, {
    ...review, collections:[{slug:'outdoor-garmin-watch-faces',title:'Outdoor Garmin Watch Faces'}]
  })).text()
  assert.match(html,/手表效果图 · Venu 3S/)
  assert.match(html,/手表斜侧面展示/)
  assert.match(html,/数据项布局/)
  assert.match(html,/屏幕显示示例/)
  assert.match(html,/展示图 1/)
  assert.match(html,/alt="Owner &lt;caption&gt;"/)
  assert.doesNotMatch(html,/hidden\.jpg|<caption>/)
  assert.match(html,/href="\/collections\/outdoor-garmin-watch-faces"/)
  const faq = JSON.parse([...html.matchAll(/data-seo-jsonld="true">(.+?)<\/script>/g)].at(-1)[1])
  assert.doesNotMatch(JSON.stringify(faq),/Venu 3S/)
  assert.match(JSON.stringify(faq),/Forerunner 965/)
})
