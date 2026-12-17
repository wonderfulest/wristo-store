import assert from 'node:assert/strict'
import { chromium } from 'playwright'

const base = process.env.STORE_URL || 'http://127.0.0.1:5217'
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const ios = 'https://apps.apple.com/app/example'
  const android = 'https://play.google.com/store/apps/details?id=example'
  for (const [width, apps] of [[320, { ios, android }], [390, { ios, android }], [375, { ios }], [1280, { ios, android }], [390, {}]]) {
    const page = await browser.newPage({ viewport: { width, height: width === 320 ? 568 : width === 1280 ? 720 : 844 } })
    page.setDefaultTimeout(5000)
    await page.route('**/*', route => {
      const url = route.request().url()
      if (url.startsWith('https://cdn.wristo.io/store/home/')) {
        const icon = url.includes('/apple-') ? 'apple' : 'google-play'
        return route.fulfill({ path: 'public/images/app-downloads/' + icon + '.svg' })
      }
      if (route.request().resourceType() === 'xhr' && !url.includes('/public/config')) {
        return route.fulfill({ json: { code: 0, data: [] } })
      }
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
    const slots = page.locator('.digits .slots span')
    assert.deepEqual(await slots.allTextContents(), [...'012345'])
    const links = page.locator('.download-panel a')
    if (apps.ios) {
      await links.first().waitFor()
      const box = await links.last().boundingBox()
      assert.ok(box.y >= 0 && box.y + box.height <= page.viewportSize().height)
      assert.ok(box.x >= 0 && box.x + box.width <= width)
    }
    assert.deepEqual(await links.evaluateAll(nodes => nodes.map(node => node.href)), Object.values(apps))
    const panel = page.locator('.download-panel')
    if (apps.ios) {
      await panel.evaluate(el => Promise.all(el.getAnimations().map(animation => animation.finished)))
      if (process.env.PREVIEW_DIR) await page.screenshot({ path: process.env.PREVIEW_DIR + '/' + width + '-local.png' })
      if (width === 320) await page.keyboard.press('Escape')
      else if (width === 375) await page.mouse.click(3, 3)
      else await panel.locator(width === 390 ? '.skip' : '.close').click()
      await panel.waitFor({ state: 'hidden' })
      await page.waitForSelector('#watch-code:focus')
      assert.equal(await input.inputValue(), '012345')
      await page.reload()
      await input.waitFor()
      assert.equal(await panel.isVisible(), false)
      const detail = '/app/244487?utm_source=Pinterest&utm_medium=organic'
      for (const entry of [detail, '/zh/code', '/']) {
        await page.evaluate(() => localStorage.removeItem('wristo.appDownload.shown'))
        await page.goto(base + entry)
        await panel.waitFor()
        assert.equal(await panel.count(), 1)
        await panel.locator(entry === '/' ? '.never' : '.skip').click()
        await panel.waitFor({ state: 'hidden' })
        await page.goto(base + '/code')
        await input.waitFor()
        assert.equal(await panel.isVisible(), false)
      }
      await page.evaluate(() => localStorage.removeItem('wristo.appDownload.shown'))
      for (const path of ['/', detail, '/code']) {
        await page.goto(base + path)
        await panel.waitFor({ state: 'attached' })
        assert.equal(await panel.isVisible(), false)
      }
    } else {
      assert.equal(await panel.isVisible(), false)
      await input.fill('')
      await input.pressSequentially('012345')
      assert.deepEqual(await slots.allTextContents(), [...'012345'])
      assert.equal(await input.evaluate(el => el.scrollLeft), 0)
      await page.locator('.help-link-inline').click()
      await page.locator('.code-help-dialog').waitFor()
      await page.keyboard.press('Escape')
      await page.locator('.code-help-dialog').waitFor({ state: 'hidden' })
      await page.locator('.code-form .outline').click()
      await page.waitForURL(/activate\?code=012345/)
      await page.goBack()
      await input.waitFor()
    }
    await page.locator('#watch-code').waitFor()
    await page.evaluate(() => document.fonts.ready)
    assert.equal(await page.evaluate(() => document.documentElement.scrollHeight - innerHeight), 0, 'code page overflow at ' + width)
    await page.close()
  }
} finally {
  await browser.close()
}
