// Run after npm run build:app. Intercept network calls except local assets and the test thumbnail.
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { preview } from 'vite'

const server = await preview({ preview: { host: '127.0.0.1', port: 4198, strictPort: true } })
const base = 'http://127.0.0.1:4198'
const src = 'https://cdn.wristo.io/products/245029/raw-373df5e8c380f5c30d0f1574189ec23dab324b054f310d937ea5b83887b66f9d.png'
const product = { appId: 245029, name: 'Preview', price: 1, rawImageUrl: src }
let browser
try {
  browser = await chromium.launch({ channel: 'chrome' })
  const page = await browser.newPage()
  const requests = []
  await page.route('**/*', route => {
    const url = new URL(route.request().url())
    if (url.href.startsWith(src)) {
      requests.push(url.href)
      return route.continue()
    }
    if (url.pathname.startsWith('/api/')) {
      const data = url.pathname.endsWith('/hot') ? [product] :
        url.pathname.includes('/products/') ? { pages: 1, list: [product] } : []
      return route.fulfill({ json: { code: 0, data } })
    }
    return url.origin === base ? route.continue() : route.abort()
  })
  for (const path of ['/en/', '/en/explore']) {
    await page.goto(base + path, { waitUntil: 'domcontentloaded' })
    const img = page.locator('img.product-img').first()
    await img.scrollIntoViewIfNeeded({ timeout: 12000 })
    await img.evaluate(image => image.decode())
    assert.equal(await img.getAttribute('src'), src + '.w400.webp')
    assert.equal(await img.getAttribute('loading'), 'lazy')
    assert.ok(await img.evaluate(image => image.naturalWidth <= 400))
    console.log(path, await img.getAttribute('src'))
  }
  assert.ok(requests.length && requests.every(url => url.endsWith('.w400.webp')))
} finally {
  await browser?.close()
  server.httpServer.close()
}
