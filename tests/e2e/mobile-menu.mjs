import assert from 'node:assert/strict'
import { chromium } from 'playwright'

const base = process.env.STORE_URL || 'http://127.0.0.1:5217'
const browser = await chromium.launch({ channel: 'chrome' })
try {
  for (const width of [390, 320, 768]) {
    const height = width === 320 ? 568 : 844
    const page = await browser.newPage({ viewport: { width, height } })
    page.setDefaultTimeout(6000)
    await page.route('**/*', route => {
      const url = route.request().url()
      if (!url.startsWith(base)) return route.abort()
      if (url.startsWith(base + '/api/')) return route.fulfill({ json: { code: 0, data: [] } })
      return route.continue()
    })
    if (width === 768) {
      await page.addInitScript(() => {
        localStorage.setItem('wristo-user', JSON.stringify({ userInfo: { nickname: 'Tester' } }))
        localStorage.setItem('selectedDevice', JSON.stringify({ displayName: 'Venu 3' }))
      })
    }
    await page.goto(base + '/zh/code', { waitUntil: 'domcontentloaded' })
    const toggle = page.locator('.mobile-menu-btn')
    const menu = page.locator('#mobile-navigation')
    await toggle.click()
    await menu.waitFor()
    assert.equal((await menu.boundingBox()).y, 60)
    assert(await menu.evaluate(el => el.scrollWidth === el.clientWidth))
    if (width === 768) {
      await menu.locator('.mobile-user-actions').waitFor()
      assert.match(await menu.locator('.device-info').innerText(), /Venu 3/)
    } else {
      assert(await menu.locator('.mobile-login').isVisible())
      if (width === 390) assert(await menu.evaluate(el => el.scrollHeight === el.clientHeight))
    }
    await menu.getByRole('button', { name: '分类' }).click()
    await menu.locator('.category-back').click()
    await menu.locator('.current').click()
    await menu.locator('.buttons.open').waitFor()
    await menu.locator('.current').click()
    await menu.locator('.device-info').click()
    await page.locator('.wristo-dialog:visible').waitFor()
    await page.keyboard.press('Escape')
    await page.locator('.wristo-dialog:visible').waitFor({ state: 'hidden' })
    assert(await menu.isVisible())
    await toggle.click()
    await menu.waitFor({ state: 'hidden' })
    await toggle.click()
    await page.setViewportSize({ width: 1024, height })
    await page.waitForFunction(() => document.body.style.overflow !== 'hidden')
    assert.equal(await toggle.getAttribute('aria-expanded'), 'false')
    await page.close()
    console.log('Mobile menu passed at', width)
  }
} finally {
  await browser.close()
}
