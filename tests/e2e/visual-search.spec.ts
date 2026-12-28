import { test, expect, BusinessError } from './product.fixture'

const base = '/api/public/products/visual/'
const privateHome = '/api/v2/home/recommendations'
const publicHome = '/api/public/v2/home/recommendations'
const product = { appId: 304, name: 'Orbit', rawImageUrl: 'https://cdn.wristo.io/raw/304.png', price: 0 }
const match = { product, display: 'analog', style: 'outdoor', palette: ['#101010', '#33cc44'], similarity: 0.924 }

test('only an explicit search sends the dial crop, device and filters @visual', async ({ page, qa }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.addInitScript(() => localStorage.setItem('selectedDevice', JSON.stringify({ id: 7, displayName: 'Fēnix 8' })))
  qa.api('GET /api/public/product-tags/tree', () => [])
  qa.api('GET ' + base + 'status', () => ({ enabled: true, upload: true }))
  qa.api('POST ' + base + 'search', () => [{ ...match, ambientMatch: true }])
  const queries = () => qa.calls.filter(req => new URL(req.url()).pathname === base + 'search')
  await page.goto(await qa.site('store') + '/en/search')
  await page.getByRole('button', { name: 'Search by image' }).click()
  const modal = page.locator('.image-dialog')
  const input = modal.locator('input[type=file]')
  await input.setInputFiles({ name: 'broken.png', mimeType: 'image/png', buffer: Buffer.from('broken') })
  await expect(modal.getByRole('alert')).toContainText('PNG')
  await expect(modal.locator('.find')).toBeDisabled()
  const png = await page.evaluate(() => {
    const c = document.createElement('canvas')
    c.width = 320
    c.height = 224
    const ctx = c.getContext('2d')!
    ctx.fillStyle = '#fff'
    ctx.fillRect(0, 0, c.width, c.height)
    ctx.fillStyle = '#282828'
    ctx.fillRect(148, 20, 24, 110)
    return c.toDataURL().split(',')[1]
  })
  await input.setInputFiles({ name: 'private.png', mimeType: 'image/png', buffer: Buffer.from(png, 'base64') })
  await modal.getByRole('slider').press('ArrowRight')
  await modal.locator('canvas').press('ArrowLeft')
  await modal.getByLabel('Display', { exact: true }).selectOption('analog')
  await modal.getByLabel('Style', { exact: true }).selectOption('outdoor')
  expect(queries()).toHaveLength(0)
  // WebKit can omit binary POST data in its network events. Retain the exact Blob
  // handed to fetch for this synthetic search, without changing the outgoing request.
  const submitted = await page.evaluateHandle(path => {
    let upload: Blob | undefined
    const send = window.fetch.bind(window)
    window.fetch = (input, init) => {
      const url = input instanceof Request ? input.url : input.toString()
      if (new URL(url, location.href).pathname === path && init?.body instanceof Blob) upload = init.body
      return send(input, init)
    }
    return () => upload
  }, base + 'search')
  await modal.locator('.find').click()
  await expect(modal.locator('.visual-matches a')).toHaveAttribute('href', /\/app\/304$/)
  await expect(modal.locator('.visual-matches')).toContainText('Always-on match 92%')
  expect(queries()).toHaveLength(1)
  const req = queries()[0]
  expect(Object.fromEntries(new URL(req.url()).searchParams)).toEqual({
    display: 'analog', style: 'outdoor', device: '7', limit: '12',
  })
  expect(req.headers()['content-type']).toBe('image/jpeg')
  expect(req.headers().authorization).toBeUndefined()
  const crop = await page.evaluate(async ({ data, submitted }) => {
    const blob = data
      ? new Blob([Uint8Array.from(atob(data), b => b.charCodeAt(0))], { type: 'image/jpeg' })
      : submitted()
    if (!blob || blob.type !== 'image/jpeg') throw new Error('Missing JPEG upload')
    const image = await createImageBitmap(blob)
    const ctx = new OffscreenCanvas(image.width, image.height).getContext('2d', { willReadFrequently: true })!
    ctx.drawImage(image, 0, 0)
    return [image.width, image.height, ctx.getImageData(0, 0, 1, 1).data[0], ctx.getImageData(200, 200, 1, 1).data[0]]
  }, { data: req.postDataBuffer()?.toString('base64'), submitted })
  expect(crop).toEqual([640, 640, 0, 255])
  await qa.capture('01-closest')
  await modal.getByLabel('Display', { exact: true }).selectOption('digital')
  await expect(modal.locator('.hits')).toHaveCount(0)
  await page.keyboard.press('Escape')
  await expect(modal).not.toBeVisible()
  await page.locator('.image-trigger').click()
  await expect(modal.locator('canvas')).toHaveCount(0)
  expect(queries()).toHaveLength(1)
})

test('model unavailable keeps ordinary search usable @visual', async ({ page, qa }) => {
  qa.api('GET /api/public/product-tags/tree', () => [])
  qa.api('GET ' + base + 'status', () => ({ enabled: true, upload: false }))
  const status = page.waitForResponse(r => new URL(r.url()).pathname === base + 'status')
  await page.goto(await qa.site('store') + '/en/search')
  await status
  await expect(page.locator('.search-hero input').first()).toBeEditable()
  await expect(page.locator('.image-trigger')).toHaveCount(0)
})

test('authenticated picks use a private request and fall back without exposing the token @visual', async ({ page, qa }) => {
  const store = await qa.signedIn('store', 'ROLE_USER')
  await page.setViewportSize({ width: 390, height: 844 })
  let expired = false
  qa.api('GET ' + privateHome, () => expired ? new BusinessError(401, 'expired') :
    { enabled: true, sections: [{ products: [{ ...product, visualPreference: 'like' },
      { ...product, name: 'Cedar', appId: 305, visualPreference: 'neutral' }] }] })
  const preferences = '/api/products/discovery/preferences'
  qa.api('POST ' + preferences, () => null)
  qa.api('GET ' + publicHome, () => ({ enabled: true, sections: [{ products: [{ ...product, name: 'Public choice' }] }] }))
  qa.api('GET /api/public/products/new', () => [])
  await page.goto(store + '/en')
  const names = page.locator('.catalog-products section .product-name')
  await expect(names).toHaveText(['Orbit', 'Cedar'])
  const requests = (path: string) => qa.calls.filter(r => new URL(r.url()).pathname === path)
  expect(requests(privateHome)[0].headers().authorization).toBe('Bearer fixture-user')
  expect(requests(publicHome)).toHaveLength(0)
  const card = page.getByRole('group', { name: 'Orbit' })
  const like = card.getByRole('button', { name: 'Like', exact: true })
  const dislike = card.getByRole('button', { name: 'Dislike', exact: true })
  await expect(like).toHaveAttribute('aria-pressed', 'true')
  expect(requests(preferences)).toHaveLength(0)
  await dislike.click()
  await expect(dislike).toHaveAttribute('aria-pressed', 'true')
  await expect(like).toHaveAttribute('aria-pressed', 'false')
  await qa.capture('02-preferences')
  await dislike.click()
  await expect(dislike).toHaveAttribute('aria-pressed', 'false')
  expect(requests(preferences).map(r => r.postDataJSON())).toEqual([
    [{ appId: 304, preference: 'dislike' }], [{ appId: 304, preference: null }],
  ])
  expect(requests(preferences).every(r => r.headers().authorization === 'Bearer fixture-user')).toBe(true)
  expired = true
  await page.reload()
  await expect(names).toHaveText(['Public choice'])
  await expect(page.locator('.face-preference')).toHaveCount(0)
  expect(requests(publicHome)).toHaveLength(1)
  expect(requests(publicHome)[0].headers().authorization).toBeUndefined()
  expect(new URL(requests(privateHome)[0].url()).search).toBe(new URL(requests(publicHome)[0].url()).search)
})

test('visual tag adoption needs confirmation and a matching index revision @visual @admin', async ({ page, qa }) => {
  const dashboard = await qa.signedIn('dashboard', 'ROLE_ADMIN')
  const root = '/api/admin/home-v2'
  const revision = 'f'.repeat(64)
  const tags = ['analog', 'sporty', 'blue']
  const profile = { display: 'analog', style: 'outdoor', density: 'high', layout: 'radial', color: 'monochrome',
    region: 'dial', basis: 'image', scenes: ['outdoor'], readability: 65, palette: match.palette, tags, review: [] }
  const entry = { appId: 304, pool: '官方精选', platform: 'all', devices: [], weight: 60,
    cooldown: 2, start: '', end: '', style: '', note: '', paused: false }
  qa.api('GET ' + root, () => ({ revision: 12, draft: { entries: [entry], excluded: [], percent: 0, poolPercent: 0 },
    status: '未发布', models: {}, history: [], stats: [] }))
  qa.api('POST ' + root + '/cards', () => ({ 304: { name: product.name, image: product.rawImageUrl, ios: true } }))
  const probe = { appearance: 'encoded', layout: 'layout' }
  const reference = root + '/visual/reference'
  const encodes = () => qa.calls.filter(r => new URL(r.url()).pathname === reference)
  qa.api('POST ' + reference, () => probe)
  qa.api('POST ' + root + '/visual', () => ({ enabled: true, upload: true, invalid: false, revision, generated: '2026-12-01T00:00:00Z',
    total: 1, indexed: 1, matched: 1, review: 0, identical: 0, near: 0, displays: { analog: 1 }, styles: { outdoor: 1 },
    items: [{ ...product, profile, existing: [], source: 'raw', image: product.rawImageUrl }] }))
  const endpoint = root + '/visual/304/tags'
  qa.api('POST ' + endpoint, () => tags)
  const writes = () => qa.calls.filter(r => new URL(r.url()).pathname === endpoint)
  await page.goto(dashboard + '/website/home-v2')
  await page.getByRole('tab', { name: '视觉搜索与分类' }).click()
  await page.getByRole('button', { name: '以图搜索' }).click()
  const buffer = await page.screenshot({ clip: { x: 0, y: 0, width: 120, height: 120 } })
  await page.locator('.visual-upload input[type=file]').setInputFiles({ name: 'photo.png', mimeType: 'image/png', buffer })
  const find = page.getByRole('button', { name: '搜索相似表盘' })
  await expect(find).toBeEnabled()
  expect(encodes()).toHaveLength(0)
  await find.click()
  await expect(page.getByText('按图片相似度排序')).toBeVisible()
  await page.getByText('仅看可补标签', { exact: true }).click()
  await expect.poll(() => qa.calls.filter(r => new URL(r.url()).pathname === root + '/visual')
    .at(-1)?.postDataJSON()).toMatchObject({ probe, untagged: true })
  expect(encodes()).toHaveLength(1)
  expect(encodes()[0].headers()['content-type']).toContain('image/jpeg')
  await page.locator('.visual .dial').click()
  const apply = page.getByRole('button', { name: '采用建议标签' })
  await apply.click()
  await page.locator('.el-message-box').getByText('取消').click()
  await expect(page.locator('.el-message-box')).not.toBeVisible()
  expect(writes()).toHaveLength(0)
  await apply.click()
  await page.getByRole('button', { name: '写入商品' }).click()
  await expect(apply).toHaveCount(0)
  expect(writes()).toHaveLength(1)
  expect(writes()[0].postDataJSON()).toEqual({ revision })
  expect(qa.calls.some(r => r.method() !== 'GET' && new URL(r.url()).pathname === root)).toBe(false)
})

test('staff can inspect a held preview without adding it to the pool or writing its tags @visual @admin',
  async ({ page, qa }) => {
    const dashboard = await qa.signedIn('dashboard', 'ROLE_ADMIN')
    const root = '/api/admin/home-v2'
    const reviewNote = '仅用于审核的图片'
    const profile = { display: 'digital', style: 'minimal', density: 'low', layout: 'center', color: 'monochrome',
      region: 'dial', basis: 'image', scenes: ['office'], readability: 70, palette: ['#121212'], tags: [],
      review: ['placeholder'], reviewNote }
    qa.api('GET ' + root, () => ({ revision: 2, draft: { entries: [], excluded: [], percent: 0, poolPercent: 0 },
      status: '未发布', models: {}, history: [], stats: [] }))
    qa.api('POST ' + root + '/cards', () => ({}))
    qa.api('POST ' + root + '/visual', req => {
      const all = req.postDataJSON().appIds == null
      return { enabled: true, invalid: false, revision: 'a'.repeat(64), generated: '2026-12-01T00:00:00Z',
        total: +all, indexed: +all, matched: +all, review: +all, held: +all, identical: 0, near: 0,
        displays: { digital: +all }, styles: { minimal: +all },
        items: all ? [{ ...product, profile, existing: [], source: 'raw', image: product.rawImageUrl }] : [] }
    })
    await page.goto(dashboard + '/website/home-v2')
    await page.getByRole('tab', { name: '视觉搜索与分类' }).click()
    await page.getByText('全部上架表盘', { exact: true }).click()
    const panel = page.locator('section.visual')
    await panel.locator('.dial').waitFor()
    await panel.locator('.metrics button').filter({ hasText: '暂缓采用' }).click()
    await expect.poll(() => qa.calls.filter(r => new URL(r.url()).pathname === root + '/visual')
      .at(-1)?.postDataJSON().state).toBe('held')
    await expect(panel.getByRole('button', { name: '加入当前池' })).toHaveCount(0)
    await panel.locator('.dial').click()
    await expect(page.getByText(reviewNote)).toBeVisible()
    await expect(page.getByRole('button', { name: '采用建议标签' })).toHaveCount(0)
    expect(qa.calls.some(r => new URL(r.url()).pathname.endsWith('/visual/304/tags'))).toBe(false)
  })
