// Run against local Vite with STORE_URL=http://127.0.0.1:5194 node tests/e2e/store-filters.mjs
import assert from 'node:assert/strict'
import { chromium } from 'playwright'

const base = process.env.STORE_URL || 'http://127.0.0.1:3000'
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const page = await browser.newPage({ viewport:{ width:390, height:844 }, reducedMotion:'reduce' })
  page.setDefaultTimeout(8000)
  const tags = (slug, names) => ({ slug, children: names.map(name => ({ name, slug:name.toLowerCase() })) })
  await page.route(base + '/api/**', request => {
    const path = new URL(request.request().url()).pathname
    const list = [{ appId:123, name:'Test watch', price:2.99 }, { appId:124, name:'Other watch', price:3 }]
    const data = path.endsWith('/tree')
      ? [tags('display-type',['Analog','Digital','Hybrid']), tags('color',['Blue','Red'])]
      : path.includes('/products/') ? { pages:1, list } : []
    return request.fulfill({ json:{ code:0, data } })
  })
  await page.goto(base + '/en/explore', { waitUntil:'domcontentloaded' })
  const measure = async root => {
    const chips = root.locator('.chips button')
    await chips.nth(8).waitFor()
    const offsets = await chips.evaluateAll(buttons => buttons.map(button => {
      const range = document.createRange()
      range.selectNodeContents(button)
      const text = range.getBoundingClientRect()
      const box = button.getBoundingClientRect()
      return [button.textContent, text.x + text.width/2 - box.x - box.width/2,
        text.y + text.height/2 - box.y - box.height/2]
    }))
    for (const [label,x,y] of offsets) {
      assert.ok(Math.abs(x) <= 1 && Math.abs(y) <= 1, label+' alignment '+[x,y])
    }
  }
  const drawer = page.locator('.face-filter-sheet')
  await page.locator('.bar button').first().click()
  await drawer.getByRole('button',{name:'Digital'}).click()
  await drawer.getByRole('button',{name:'Under $3'}).click()
  await measure(drawer)
  await drawer.getByRole('button',{name:'Blue'}).click()
  await drawer.locator('.apply-row button').last().click()
  await page.waitForURL(url => url.searchParams.get('category')==='tag:blue' && url.searchParams.get('price')==='under3')
  await page.locator('.results .product-name').first().waitFor()
  assert.deepEqual(await page.locator('.results .product-name').allTextContents(), ['Test watch'])
  await page.setViewportSize({width:1440,height:900})
  await measure(page.locator('.explore aside'))
  await page.setViewportSize({width:390,height:844})
  await page.locator('nav a[href*="shelf=saved"]').click()
  await page.locator('.my-faces').waitFor()
  assert.equal(await page.locator('nav a[aria-current=page]').count(),1)
  console.log('Passed mobile and desktop chip alignment, combined filters and active navigation')
} finally {
  await browser.close()
}
