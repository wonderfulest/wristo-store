import assert from 'node:assert/strict'
import { chromium } from 'playwright'

const base = process.env.STORE_URL || 'http://localhost:5217'
const ios = 'https://apps.apple.com/app/example'
const android = 'https://play.google.com/store/apps/details?id=example'
const browser = await chromium.launch({ channel: 'chrome' })
try {
  for (const width of [1440, 390, 320, 880, 768]) {
    const page = await browser.newPage({
      viewport: { width, height: width > 850 ? 900 : 844 },
      userAgent: width === 320 ? 'Mozilla/5.0 (Android)' : undefined,
    })
    const events = []
    await page.route('**/*', route => {
      const request = route.request()
      const url = request.url()
      if (url.includes('/public/config')) {
        const apps = width === 768 ? {} : width === 880 ? { ios } : { ios, android }
        return route.fulfill({ json: { code: 0, data: { wristo_companion_apps: JSON.stringify(apps) } } })
      }
      if (url.includes('/public/app-referral')) {
        events.push(Object.fromEntries(new URLSearchParams(request.postData())))
        return route.fulfill({ status: 204 })
      }
      if (url.startsWith(base + '/api/') || request.resourceType() === 'xhr') return route.fulfill({ json: { code: 0, data: [] } })
      if (!url.startsWith(base)) return route.abort()
      return route.continue()
    })
    await page.goto(base + (width === 880 ? '/zh' : '') + '/app?from=unlock&id=123', { waitUntil: 'domcontentloaded' })
    const hero = page.locator('.landing')
    await hero.locator('[aria-busy=false]').waitFor({ timeout: 10000 })
    await hero.locator('img').evaluateAll(images => Promise.all(images.map(img => img.decode())))
    assert.equal(await hero.locator('.scan canvas').isVisible(), width > 850)
    assert.equal(await hero.locator('.links a').count(), width === 768 ? 0 : width === 880 ? 1 : 2)
    assert.ok(await hero.locator('h1, .links a, .face, .phone').evaluateAll(nodes => nodes.every(node => {
      const rect = node.getBoundingClientRect()
      return rect.left >= 0 && rect.right <= window.innerWidth
    })))
    if (process.env.SHOTS) await page.screenshot({ path: process.env.SHOTS + '/' + width + '.png', fullPage: true })
    if (width === 768) {
      assert.equal(await hero.locator('[role=status]').isVisible(), true)
    } else {
      const link = hero.locator('.links a').first()
      assert.equal(await link.getAttribute('href'), width === 320 ? android : ios)
      await link.evaluate(el => el.addEventListener('click', e => e.preventDefault()))
      const sent = page.waitForResponse('**/api/public/app-referral')
      await link.click()
      await sent
      assert.deepEqual(events, ['visit', width === 320 ? 'android' : 'ios'].map(event => ({ source:'unlock', appId:'123', event })))
    }
    await page.close()
  }
} finally {
  await browser.close()
}
