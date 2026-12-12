import assert from 'node:assert/strict'
import { chromium } from 'playwright'

const base = process.env.STORE_URL || 'http://127.0.0.1:5217'
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const ios = 'https://apps.apple.com/app/example'
  const android = 'https://play.google.com/store/apps/details?id=example'
  for (const [width, apps] of [[320, { ios, android }], [390, { ios }], [1280, { ios, android }], [390, {}]]) {
    const page = await browser.newPage({ viewport: { width, height: 568 } })
    page.setDefaultTimeout(5000)
    await page.route('**/*', route => {
      const url = route.request().url()
      if (url.includes('/public/config')) {
        const data = { wristo_companion_apps: JSON.stringify(apps) }
        return route.fulfill({ json: { code: 0, data } })
      }
      if (!url.startsWith(base) || url.startsWith(base + '/api/')) return route.abort()
      return route.continue()
    })
    await page.goto(base + '/code?code=012345')
    const input = page.locator('#watch-code')
    await input.waitFor()
    assert.equal(await input.inputValue(), '012345')
    const links = page.locator('.download-panel a')
    if (apps.ios) {
      await links.first().waitFor()
      const box = await links.last().boundingBox()
      assert.ok(box.y >= 0 && box.y + box.height <= Math.min(568, (await input.boundingBox()).y))
      assert.ok(box.x >= 0 && box.x + box.width <= width)
    }
    assert.deepEqual(await links.evaluateAll(nodes => nodes.map(node => node.href)), Object.values(apps))
    await page.close()
  }
} finally {
  await browser.close()
}
