import assert from 'node:assert/strict'
import { chromium } from 'playwright'

const base = process.env.STORE_URL || 'http://127.0.0.1:5217'
const browser = await chromium.launch({ channel: 'chrome' })
try {
  for (const [width, height] of [[1280, 900], [390, 844], [320, 568]]) {
    const page = await browser.newPage({ viewport: { width, height } })
    page.setDefaultTimeout(5000)
    const requests = []
    await page.route('**/*', route => {
      const req = route.request()
      if (req.url().includes('/public/trials/v1/activate-purchase')) {
        requests.push(req.postDataJSON())
        return route.fulfill({ json: { code: 0, data: { isPurchase: requests.length > 1 } } })
      }
      if (['xhr', 'fetch'].includes(req.resourceType())) {
        return route.fulfill({ json: { code: 0, data: [] } })
      }
      if (!req.url().startsWith(base + '/')) return route.abort()
      return route.continue()
    })
    await page.goto(base + '/en/activate?code=342432')
    const code = page.locator('#activation-code')
    const email = page.locator('#purchase-email')
    const submit = page.locator('.activation-btn')
    await email.focus()
    assert.equal(await code.inputValue(), '342432')
    assert.equal(await page.locator('.screen b').textContent(), '342 432')
    assert.equal(await submit.isDisabled(), true)
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width)
    if (process.env.PREVIEW_DIR) {
      await page.locator('.already-purchased-page').screenshot({ path: process.env.PREVIEW_DIR + '/activate-' + width + '.png' })
    }
    await page.locator('.help-link-inline').click()
    await page.locator('.code-help-dialog').waitFor()
    await page.keyboard.press('Escape')
    await page.locator('.code-help-dialog').waitFor({ state: 'hidden' })
    await page.locator('.install-guide').click()
    assert.equal(await page.locator('.installation-card li').count(), 4)
    assert.equal(await page.locator('.installed-action').innerText(), 'Back to activation')
    await page.locator('.installed-action').click()
    await page.locator('.installation-card').waitFor({ state: 'hidden' })
    await page.locator('#activation-code:focus').waitFor()
    await code.fill('012345')
    assert.deepEqual(await page.locator('.slots span').allTextContents(), [...'012345'])
    assert.equal(await page.locator('.screen b').textContent(), '012 345')
    await email.fill('invalid')
    assert.equal(await submit.isDisabled(), true)
    await email.fill('test@example.com')
    await submit.click()
    await page.locator('.error-message').waitFor()
    await submit.click()
    await page.locator('.success-message').waitFor()
    assert.deepEqual(requests, Array(2).fill({ email: 'test@example.com', code: '012345' }))
    await page.close()
  }
} finally {
  await browser.close()
}
