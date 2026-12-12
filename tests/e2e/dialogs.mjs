import assert from 'node:assert/strict'
import { chromium } from 'playwright'

const base = process.env.STORE_URL || 'http://127.0.0.1:5217'
const browser = await chromium.launch({ channel: 'chrome' })
try {
  for (const width of [1280, 390, 320]) {
    const mobile = width < 680
    const height = width === 320 ? 568 : 844
    const page = await browser.newPage({ viewport: { width, height }, reducedMotion: width === 320 ? 'reduce' : 'no-preference' })
    page.setDefaultTimeout(5000)
    await page.route('**/*', route => {
      const url = route.request().url()
      if (!url.startsWith(base)) return route.abort()
      if (url.includes('/garmin-devices/list')) {
        const data = Array.from({ length: 36 }, (_, id) => ({ id, displayName: 'Venu ' + id, deviceFamily: 'Garmin' }))
        return route.fulfill({ json: { code: 0, data } })
      }
      if (url.startsWith(base + '/api/')) return route.fulfill({ json: { code: 0, data: [] } })
      return route.continue()
    })
    await page.goto(base + '/en/code', { waitUntil: 'domcontentloaded' })
    for (const trigger of ['.help-link-inline', '.download-link']) {
      const button = page.locator(trigger).first()
      await button.click()
      const dialog = page.locator('.wristo-dialog:visible')
      await dialog.waitFor()
      await page.waitForFunction(() => !document.querySelector('.dialog-fade-enter-active'))
      if (trigger === '.help-link-inline') {
        assert.equal(await dialog.locator('.el-button--primary').evaluate(el => getComputedStyle(el).backgroundColor), 'rgb(41, 76, 59)')
      }
      const box = await dialog.boundingBox()
      if (process.env.PREVIEW_DIR) await dialog.screenshot({ path: process.env.PREVIEW_DIR + '/' + width + trigger + '.png' })
      assert.ok(Math.abs(box.y + box.height / 2 - (mobile ? height - box.height / 2 : height / 2)) < 2, JSON.stringify(box))
      assert.ok(await dialog.locator('.el-dialog__body').evaluate(el => el.scrollWidth <= el.clientWidth + 1))
      assert.ok(await dialog.evaluate(el => el.closest('[role=dialog]').contains(document.activeElement)))
      if (mobile && trigger === '.help-link-inline') {
        const grip = await dialog.locator('.sheet-grip').boundingBox()
        await page.mouse.move(width / 2, grip.y + 10)
        await page.mouse.down()
        await page.mouse.move(width / 2, grip.y + 92)
        await page.mouse.up()
      } else await page.keyboard.press('Escape')
      await dialog.waitFor({ state: 'hidden' })
      await page.waitForFunction(selector => document.activeElement.matches(selector), trigger)
    }
    if (!mobile) {
      await page.goto(base + '/en/explore', { waitUntil: 'domcontentloaded' })
      await page.locator('.explore aside button.choice:visible').first().click()
      const selector = page.locator('.device-selector-dialog')
      await selector.locator('.device-item').first().click()
      await selector.locator('.device-list').evaluate(el => { el.scrollTop = el.scrollHeight })
      await selector.locator('.confirm-device').click({ trial: true })
      await selector.locator('input').fill('Venu 35')
      assert.equal(await selector.locator('.device-item').count(), 1)
      await page.keyboard.press('Escape')
      await selector.waitFor({ state: 'hidden' })
    }
    await page.close()
    console.log('Passed dialogs at', width)
  }
} finally {
  await browser.close()
}
