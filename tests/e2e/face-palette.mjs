import assert from 'node:assert/strict'
import { chromium, devices } from 'playwright'

const browser = await chromium.launch({ channel: 'chrome' })
try {
  for (const [width, device, host] of [
    [1360, null, null],
    [390, 'iPhone 13', 'apps.apple.com'],
    [412, 'Pixel 7', 'play.google.com'],
  ]) {
    const page = await browser.newPage({ ...devices[device], viewport: { width, height: 844 } })
    page.setDefaultTimeout(15000)
    await page.addLocatorHandler(page.getByText('Continue browsing', { exact: true }), async () => {
      await page.getByText('Continue browsing', { exact: true }).click()
    })
    if (!device) {
      // Simulate the manual-only response for a pre-3.6 release.
      await page.route('**/app/245029/palette?exact=false', route => route.fulfill({
        json: { code: 0, data: { colors: [], regions: [], fromBuild: false, schema: '', preview: null } }
      }), { times: 1 })
      const metadata = page.waitForResponse(r => r.url().includes('/app/245029/palette?exact=false'))
      await page.goto((process.env.BASE_URL || 'http://127.0.0.1:3000') + '/en/app/245029', {waitUntil:'domcontentloaded'})
      assert.deepEqual((await (await metadata).json()).data.colors, [])
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
      assert.equal(await page.locator('.palette-launch').count(), 0)
    }
    await page.goto((process.env.BASE_URL || 'http://127.0.0.1:3000') + '/en/app/245029', {waitUntil:'domcontentloaded'})
    const open = page.locator('.palette-launch')
    await open.click()
    const dialog = page.locator('.palette-dialog')
    const canvas = dialog.locator('canvas')
    await canvas.waitFor()
    await dialog.getByText('Adjustable colors only', {exact:true}).waitFor({timeout:60000})
    const getApp = dialog.locator('.get-app')
    await getApp.waitFor()
    if (host) {
      assert.equal(new URL(await getApp.getAttribute('href')).hostname, host)
      assert.equal(await dialog.locator('.picker').count(), 0)
    } else {
      await getApp.click()
      const picker = dialog.locator('.picker')
      await picker.waitFor()
      assert.equal(await picker.locator('a svg').count(), 2)
      assert.deepEqual(await picker.locator('a:has(svg)').evaluateAll(links => links.map(a => a.hostname)), ['apps.apple.com', 'play.google.com'])
      if (process.env.PALETTE_OUTPUT) await page.screenshot({path:process.env.PALETTE_OUTPUT+'/download-qr.png'})
      await page.keyboard.press('Escape')
      await picker.waitFor({state:'hidden'})
    }
    const frame = () => canvas.evaluate(el => el.toDataURL())
    const original = await frame()
    assert.equal(await dialog.locator('.slots button').count(), 6)
    assert.ok(await dialog.evaluate(el => el.scrollWidth <= el.clientWidth))
    await dialog.getByText('Glacier',{exact:true}).click()
    const glacier = await frame()
    if (process.env.PALETTE_OUTPUT) await canvas.screenshot({path:process.env.PALETTE_OUTPUT+'/glacier-'+width+'.png'})
    assert.ok(glacier !== original)
    const compare = dialog.locator('.compare')
    await compare.hover()
    await page.mouse.down()
    assert.ok(await frame() === original)
    await page.mouse.up()
    assert.ok(await frame() === glacier)
    await dialog.getByText('Reset',{exact:true}).click()
    assert.ok(await frame() === original)
    await dialog.locator('.slots button').nth(2).click()
    if (process.env.PALETTE_OUTPUT) await page.screenshot({path:process.env.PALETTE_OUTPUT+'/app-'+width+'.png'})
    const hex = dialog.locator('#palette-hex')
    await hex.fill('ZZ')
    assert.ok(await dialog.locator('.copy').isDisabled())
    await hex.fill('#ff99aa')
    assert.equal(await hex.inputValue(),'FF99AA')
    await dialog.locator('.close').click()
    await open.click()
    assert.equal(await hex.inputValue(),'FF99AA')
    const guide = dialog.locator('.instructions')
    await guide.waitFor()
    assert.match(await guide.innerText(), /Everest Expedition/)
    assert.match(await guide.innerText(), /Color Code/)
    await dialog.locator('.guide-toggle').click()
    assert.ok(await dialog.locator('#palette-guide').isVisible())
    await dialog.locator('.copy').click()
    assert.ok(await guide.isVisible())
    await page.close()
    console.log(width, 'palette passed')
  }
} finally {
  await browser.close()
}
