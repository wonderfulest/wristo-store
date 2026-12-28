import { test, expect } from './product.fixture'
import { fileURLToPath } from 'node:url'

const devices = [
  { id: 31, deviceId: 'venu3', displayName: 'Venu 3', deviceFamily: 'Venu' },
  { id: 72, deviceId: 'fr965', displayName: 'Forerunner 965', deviceFamily: 'Forerunner' },
]

test('a visitor can browse enabled gallery photos with a keyboard and return to the cover @free @device', async ({ page, qa }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  const root = 'https://gallery.example.test/'
  const requested: string[] = []
  await page.route(root + '**', route => {
    const name = new URL(route.request().url()).pathname.slice(1)
    requested.push(name)
    const local = name === 'raw.png' ? 'activation-venu3.png' : 'utilities/quick-counter-venu3.png'
    return route.fulfill({ path: fileURLToPath(new URL('../../public/images/' + local, import.meta.url)) })
  })
  qa.api('GET /api/public/products/app/713', () => ({
    appId: 713, name: 'Summit', price: 0, rawImageUrl: root + 'raw.png',
    productImages: [
      { id: 31, imageUrl: root + 'hidden.png', isActive: 0, altText: 'Retired design' },
      { id: 32, imageUrl: root + 'side.png', isActive: 1, altText: 'Side view' },
      { id: 33, fileName: 'hero_venu3s.png', imageUrl: root + 'raw.png', isActive: 1, altText: 'Cover' },
      { id: 34, imageUrl: root + 'side.png', isActive: 1, altText: 'Duplicate' },
    ],
  }))
  qa.api('GET /api/public/products/visual/similar/713', () => [])
  qa.api('GET /api/public/products/app/713/palette', () => null)
  await page.goto(await qa.site('store') + '/en/product/713')
  const stage = page.locator('.product-gallery__stage')
  const image = stage.locator('img')
  await expect(image).toHaveAttribute('src', root + 'raw.png')
  await expect(stage.locator('.product-gallery__counter')).toHaveText('1 / 2')
  await expect.poll(() => image.evaluate(el => (el as HTMLImageElement).naturalWidth)).toBeGreaterThan(100)
  await qa.capture('01-cover')
  await stage.press('ArrowRight')
  await expect(image).toHaveAttribute('alt', 'Side view')
  await expect(image).toHaveAttribute('src', root + 'side.png')
  await expect(stage.locator('.product-gallery__counter')).toHaveText('2 / 2')
  await expect.poll(() => image.evaluate(el => (el as HTMLImageElement).naturalWidth)).toBeGreaterThan(100)
  await qa.capture('02-active-photo')
  await stage.press('ArrowRight')
  await expect(image).toHaveAttribute('src', root + 'raw.png')
  expect(requested).not.toContain('hidden.png')
})

test('product cover keeps preview ahead of the Garmin fallback when the original is missing @free', async ({ page, qa }) => {
  const previewImageUrl = 'https://gallery.example.test/preview.png'
  const garminImageUrl = 'https://gallery.example.test/garmin.png'
  const origin = await qa.site('store')
  await page.route('https://gallery.example.test/**', route => {
    const name = route.request().url() === previewImageUrl ? 'activation-venu3.png' : 'utilities/quick-counter-venu3.png'
    return route.fulfill({ path: fileURLToPath(new URL('../../public/images/' + name, import.meta.url)) })
  })
  for (const [appId, preview, expected] of [[714, previewImageUrl, previewImageUrl], [715, '', garminImageUrl]] as const) {
    qa.api('GET /api/public/products/app/' + appId, () => ({
      appId, name: 'Summit', price: 0, rawImageUrl: '', previewImageUrl: preview, garminImageUrl, productImages: [],
    }))
    qa.api('GET /api/public/products/visual/similar/' + appId, () => [])
    qa.api('GET /api/public/products/app/' + appId + '/palette', () => null)
    await page.goto(origin + '/en/product/' + appId)
    const image = page.locator('.product-gallery__stage img')
    await expect.poll(() => image.evaluate(el => (el as HTMLImageElement).naturalWidth)).toBeGreaterThan(100)
    await qa.capture(preview ? '01-preview' : '02-garmin')
    await expect(image).toHaveAttribute('src', expected)
  }
})

test('device choice refreshes both feeds, deduplicates daily picks and survives reload @free @device', async ({ page, qa }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  const dailyPath = '/api/public/v2/home/recommendations'
  const query = (requestUrl: string) => new URL(requestUrl).searchParams
  const a = { appId: 71, name: 'Orbit', price: 0 }
  const b = { appId: 72, name: 'Glacier', price: 3.99 }
  qa.api('GET /api/public/products/garmin-devices/list', () => devices)
  qa.api('GET /api/public/products/garmin-devices/get/72', () => devices[1])
  qa.api('GET ' + dailyPath, req => query(req.url()).get('device') === '72'
    ? { enabled: true, sections: [{ products: [b] }, { products: [a, b] }] }
    : { enabled: false, sections: [] })
  qa.api('GET /api/public/products/hot', req => query(req.url()).get('device') === '72' ? [b] : [a])
  qa.api('GET /api/public/products/new', () => [a, b])
  await page.goto(await qa.site('store') + '/en')
  const names = page.locator('#catalog-products-panel .product-name')
  await expect(names).toHaveText(['Orbit'])
  await page.locator('.device-shortcut').click()
  await page.locator('.device-selector-content input').fill('965')
  const candidate = page.locator('.device-selector-content .device-item')
  await expect(candidate).toHaveCount(1)
  await candidate.press('Enter')
  await expect(candidate).toHaveAttribute('aria-pressed', 'true')
  await qa.capture('01-watch')
  await page.locator('.confirm-device').click()
  await expect(page.locator('.device-shortcut')).toHaveText('Forerunner 965')
  await expect(names).toHaveText(['Glacier'])
  const picks = page.locator('.catalog-products section .product-name')
  await expect(picks).toHaveText(['Glacier', 'Orbit'])
  await page.locator('.device-shortcut').scrollIntoViewIfNeeded()
  await qa.capture('02-feed')
  await page.locator('#catalog-tab-popular').press('ArrowLeft')
  await expect(page.locator('#catalog-tab-latest')).toHaveAttribute('aria-selected', 'true')
  await expect(names).toHaveText(['Orbit', 'Glacier'])
  await page.reload()
  await expect(page.locator('.device-shortcut')).toHaveText('Forerunner 965')
  await expect(picks).toHaveText(['Glacier', 'Orbit'])
  const queries = qa.calls.filter(req => new URL(req.url()).pathname === dailyPath).map(req => query(req.url()))
  expect(queries.map(q => q.get('device'))).toEqual(['0', '72', '72'])
  expect(queries[0].get('cohort')).toBeTruthy()
  expect(new Set(queries.map(q => q.get('cohort'))).size).toBe(1)
  expect(queries.every(q => q.get('platform') === 'web')).toBe(true)
})
