import { test, expect, apiPath, BusinessError } from './product.fixture'
import type { Page } from 'playwright/test'

async function dismissCustomOrder(page: Page) {
  const prompt = page.getByRole('dialog', { name: 'Your own custom watch face' })
  await prompt.getByRole('button', { name: 'Not now' }).click()
  // Element Plus keeps the overlay during its exit transition.
  await expect(prompt).toBeHidden()
  await expect(page.locator('.el-overlay:visible')).toHaveCount(0)
}

const orders = '/api/mch/purchases/page'
const orderPage = (appId: number, name: string) => ({
  pageNum: 1, pageSize: 10, total: 1, pages: 1,
  list: [{
    id: appId + 1000, appId, userId: 804, email: 'customer@example.test',
    product: { name, appId, price: 3.99 }, isBundle: false, countryCode: 'FR',
    status: 1, statusDesc: 'SUCCESS', tax: 20, earnings: 250, total: 399, grandTotal: 399, currencyCode: 'USD',
    deviceDisplayName: 'Venu 3', paymentMethod: 'paddle', origin: 'store',
    createdAt: '2026-06-01T12:00:00Z', updatedAt: '2026-06-01T12:00:00Z',
  }],
})

test('merchant can retry an unavailable order page and inspect a masked order @merchant @locale', async ({ page, qa }) => {
  const merchant = await qa.signedIn('merchant', 'ROLE_MERCHANT')
  let attempts = 0
  qa.api('POST ' + orders, () => ++attempts === 1 ? null : orderPage(304, 'Orbit'))
  await page.goto(merchant + '/fr/account/history')
  await expect(page.locator('.retry-btn')).toBeVisible()
  await qa.capture('01-retry')
  await expect(page.locator('.retry-btn')).toHaveText('Réessayer')
  await page.locator('.retry-btn').click()
  const row = page.locator('.purchase-table tbody tr')
  await expect(row).toContainText('Orbit')
  expect(qa.calls.filter(r => new URL(r.url()).pathname === orders).map(r => r.postDataJSON().pageNum))
    .toEqual([1, 1])
  await expect(row.locator('.email-mask')).toHaveText('cu***er@example.test')
  await row.getByRole('button').click()
  const dialog = page.getByRole('dialog')
  await expect(dialog).toContainText('Orbit')
  await expect(dialog).not.toContainText('customer@example.test')
  await qa.capture('02-order')
  await expect(dialog).toHaveAccessibleName('Détails de la commande')
  await expect(dialog).not.toContainText(/NaN|undefined/)
  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
})

for (const [lang, nav, status, details] of [
  ['en', 'History', 'Success', 'Order Details'],
  ['zh', '订单', '成功', '订单详情'],
  ['fr', 'Historique', 'Réussite', 'Détails de la commande'],
  ['es', 'Historial', 'Correcto', 'Detalles del pedido'],
  ['it', 'Cronologia', 'Riuscito', 'Dettagli ordine'],
  ['de', 'Bestellverlauf', 'Erfolgreich', 'Bestelldetails'],
]) {
  test(`${lang} merchant order on a phone uses the selected locale and transaction currency @merchant @device @locale`, async ({ page, qa }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    const merchant = await qa.signedIn('merchant', 'ROLE_MERCHANT')
    const data = orderPage(304, 'Orbit')
    Object.assign(data.list[0], { currencyCode: 'EUR', credit: null, discount: 0, user: { username: 'customer@example.test' } })
    qa.api('POST ' + orders, () => data)
    await page.goto(merchant + '/' + lang + '/account/history')
    const row = page.locator('.purchase-table tbody tr')
    await expect(row).toContainText('Orbit')
    await qa.capture('01-history-' + lang)
    await expect(page.locator('a[href$="/account/history"]').first()).toHaveText(nav)
    await expect(row.locator('.status-badge')).toHaveText(status)
    await row.getByRole('button').click()
    const dialog = page.getByRole('dialog')
    await expect(dialog).toBeVisible()
    await qa.capture('02-order-' + lang)
    await expect(dialog).toHaveAccessibleName(details)
    await expect(dialog).toContainText('cu***er@example.test')
    expect(await dialog.innerText()).not.toMatch(/NaN|undefined|customer@example\.test/)
    expect(await dialog.evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1)
    const money = new Intl.NumberFormat(lang, { style: 'currency', currency: 'EUR' })
    const total = dialog.getByText(money.format(3.99), { exact: true })
    await total.scrollIntoViewIfNeeded()
    await expect(total).toBeInViewport()
    await expect(dialog).toContainText(money.format(0))
    await qa.capture('03-amounts-' + lang)
  })
}

test('retry keeps the failed page and reset returns to page one @merchant', async ({ page, qa }) => {
  const merchant = await qa.signedIn('merchant', 'ROLE_MERCHANT')
  const pages: number[] = []
  qa.api('POST ' + orders, req => {
    const { pageNum } = req.postDataJSON()
    pages.push(pageNum)
    if (pages.length === 2) return null
    return { ...orderPage(304, pageNum === 1 ? 'Orbit' : 'Glacier'), pageNum, pages: 2, total: 11 }
  })
  await page.goto(merchant + '/en/account/history')
  await page.locator('.pagination-controls button').last().click()
  await page.locator('.retry-btn').click()
  await expect(page.locator('.purchase-table tbody')).toContainText('Glacier')
  await qa.capture('01-page-two')
  await page.locator('.filters .filter-btn').last().click()
  await expect(page.locator('.purchase-table tbody')).toContainText('Orbit')
  expect(pages).toEqual([1, 2, 2, 1])
})

test('merchant sees the latest filter even if an older request finishes last @merchant', async ({ page, qa }) => {
  const merchant = await qa.signedIn('merchant', 'ROLE_MERCHANT')
  let release!: () => void
  const slow = new Promise<void>(resolve => { release = resolve })
  qa.api('POST ' + orders, async req => {
    const { appId } = req.postDataJSON()
    if (appId === 304) await slow
    return appId === 305 ? orderPage(305, 'Glacier') : orderPage(304, 'Orbit')
  })
  await page.goto(merchant + '/en/account/history')
  const result = page.locator('.purchase-table tbody')
  await expect(result).toContainText('Orbit')
  const filter = page.locator('input.filter-input').first()
  const search = page.locator('.filters .primary')
  const stale = page.waitForResponse(res => new URL(res.url()).pathname === orders && res.request().postDataJSON().appId === 304)
  try {
    await filter.fill('304')
    await search.click()
    await expect(page.locator('.loading-container')).toBeVisible()
    await filter.fill('305')
    await search.click()
    await expect(result).toContainText('Glacier')
  } finally { release() }
  await (await stale).finished()
  await page.waitForLoadState('networkidle')
  await qa.capture('01-final-filter')
  await expect(result).toContainText('Glacier')
  await expect(result).not.toContainText('Orbit')
})

test('administrator searches the draft, reads screening reasons and leaves it unchanged @admin', async ({ page, qa }) => {
  const dashboard = await qa.signedIn('dashboard', 'ROLE_ADMIN')
  const entries = [304, 305].map(appId => ({
    appId, pool: '官方精选', platform: 'all', devices: [], weight: 60,
    cooldown: 2, start: '', end: '', style: '', note: '', paused: false,
  }))
  qa.api('GET /api/admin/home-v2', () => ({
    revision: 12, draft: { entries, excluded: [], percent: 0, poolPercent: 0 },
    status: '未发布', models: {}, history: [{ version: 9 }], stats: [],
  }))
  qa.api('POST /api/admin/home-v2/cards', () => ({
    304: { name: 'Orbit', ios: true, banner: false, image: '' },
    305: { name: 'Glacier', ios: false, banner: false, image: '', reason: '缺少商店链接' },
  }))
  await page.goto(dashboard + '/website/home-v2')
  await expect(page.locator('main .app-name')).toHaveText(['Orbit', 'Glacier'])
  await qa.capture('01-pool')
  const search = page.getByPlaceholder('搜索池内名称或 App ID')
  await search.fill('glacier')
  await expect(page.locator('main .app-name')).toHaveText(['Glacier'])
  await expect(page.locator('.screening-reason')).toHaveText('缺少商店链接')
  await qa.capture('02-filtered')
  await search.fill('304')
  await expect(page.locator('main .app-name')).toHaveText(['Orbit'])
  expect(qa.calls.filter(req => req.method() !== 'GET' && req.url().includes('/api/admin/'))
    .map(req => new URL(req.url()).pathname)).toEqual(['/api/admin/home-v2/cards'])
})

test('administrator can keep edits or reload after another editor changes the draft @admin', async ({ page, qa }) => {
  const dashboard = await qa.signedIn('dashboard', 'ROLE_ADMIN')
  const endpoint = '/api/admin/home-v2'
  const draft = (appId: number) => ({
    entries: [{ appId, pool: '官方精选', platform: 'all', devices: [], weight: 60, cooldown: 2,
      start: '', end: '', style: '', note: '', paused: false }],
    // Old drafts can omit optional defaults. Object key order is not an editorial change.
    rules: [appId === 304
      ? { device: 7, series: '', pool: '官方精选', boost: 2 }
      : { boost: 2, pool: '官方精选', series: '', device: 7 }],
    excluded: [], percent: 0, poolPercent: 0,
  })
  let revision = 12
  const saves: { revision: string | null; publish: string | null; paused: boolean }[] = []
  qa.api('GET ' + endpoint, () => ({
    revision, status: '未发布', models: {}, history: [], stats: [],
    draft: {
      ...draft(revision === 12 ? 304 : 305),
      ...(revision === 14 ? { sections: [
        { key: 'discover', pool: '@catalog', platform: 'all', count: 10, enabled: true },
        { key: 'featured', pool: '官方精选', platform: 'all', count: 10, enabled: true },
      ] } : {}),
    },
  }))
  qa.api('POST ' + endpoint + '/cards', () => ({
    304: { name: 'Orbit', ios: true, banner: false, image: '' },
    305: { name: 'Glacier', ios: true, banner: false, image: '' },
  }))
  qa.api('PUT ' + endpoint, req => {
    const params = new URL(req.url()).searchParams
    saves.push({ revision: params.get('revision'), publish: params.get('publish'), paused: req.postDataJSON().entries[0].paused })
    return new BusinessError(409, '草稿已更新')
  })
  await page.goto(dashboard + '/website/home-v2')
  const row = page.locator('main .el-table__row').filter({ hasText: 'Orbit' })
  await row.locator('.el-switch').click()
  await expect(row).toContainText('暂停')
  revision = 13
  const save = page.getByRole('button', { name: '保存草稿', exact: true })
  await save.click()
  const conflict = page.locator('.el-message-box')
  await expect(conflict).toContainText('草稿版本冲突')
  await expect(conflict).toContainText('最新草稿为 13')
  await qa.capture('01-conflict')
  await expect(conflict).toContainText('差异项为推荐产品池。')
  await conflict.getByText('保留本页编辑').click()
  await expect(conflict).toBeHidden()
  await expect(row).toContainText('暂停')
  await expect(page.getByText('草稿 V12', { exact: true })).toBeVisible()
  expect(saves).toEqual([{ revision: '12', publish: 'false', paused: true }])
  await qa.capture('02-keep')
  await save.click()
  await conflict.getByText('放弃编辑并载入最新').click()
  await expect(page.locator('main .app-name')).toHaveText(['Glacier'])
  await expect(page.getByText('草稿 V13', { exact: true })).toBeVisible()
  expect(saves).toEqual(Array(2).fill({ revision: '12', publish: 'false', paused: true }))
  await qa.capture('03-reload')
  // Reordering the two sections is a real change, even when each object is unchanged.
  revision = 14
  await save.click()
  await expect(conflict).toContainText('差异项为首页栏目。')
  await qa.capture('04-section-order')
  await conflict.getByText('保留本页编辑').click()
  await expect(conflict).toBeHidden()
  expect(saves.at(-1)).toEqual({ revision: '13', publish: 'false', paused: false })
  expect(saves).toHaveLength(3)
})

test('premium designer opens Garmin projects, filters own designs and switches view @designer', async ({ page, qa }) => {
  const studio = await qa.signedIn('studio', 'ROLE_DESIGNER', {
    premium: { active: true, lifetime: true, expiresAt: null },
    device: { id: 31, displayName: 'Venu 3', deviceId: 'venu3' },
  })
  const cards = [
    { id: 701, appId: 304, designUid: 'qa-701', name: 'Orbit', status: 1 },
    { id: 702, appId: 305, designUid: 'qa-702', name: 'Glacier', status: 1, cover: { url: '/screen-default.png' } },
  ]
  qa.api('GET /api/dsn/products/publish/pending-list', () => [])
  qa.api('GET /api/public/platform-versions', () => ({ connectIqAppBuild: { version: '3.9.9' } }))
  qa.api('GET /api/dsn/design/cards', req => {
    const name = new URL(req.url()).searchParams.get('name') || ''
    const list = cards.filter(card => card.name.includes(name))
    return { pageNum: 1, pageSize: 10, total: list.length, pages: 1, list }
  })
  await page.goto(studio + '/')
  await dismissCustomOrder(page)
  await page.locator('.choices a').filter({ hasText: 'Garmin' }).click()
  await expect(page).toHaveURL(studio + '/designs', { timeout: 15_000 })
  const items = page.locator('.my-designs .design-item')
  await expect(items).toHaveCount(2)
  await expect(page.locator('.collection-count')).toHaveText('2 designs')
  const thumbnail = items.locator('img.background-image')
  await expect(thumbnail).toHaveAttribute('alt', 'Glacier')
  await expect.poll(() => thumbnail.evaluate(el => (el as HTMLImageElement).naturalWidth)).toBeGreaterThan(100)
  await expect(items.locator('.placeholder-circle')).toHaveCount(1)
  await qa.capture('01-designs')
  const input = page.locator('.name-filter input')
  await input.fill('Glacier')
  await input.press('Enter')
  await expect(items).toHaveCount(1)
  await expect(items).toContainText('Glacier')
  const other = page.locator('.view-switch [aria-pressed=false]')
  const label = await other.innerText()
  await other.click()
  await expect(page.locator('.view-switch [aria-pressed=true]')).toHaveText(label)
  await expect(items).toHaveCount(1)
  const reads = qa.calls.filter(req => req.url().includes('/dsn/design/cards'))
  expect(reads.length).toBeGreaterThanOrEqual(2)
  expect(reads.every(req => new URL(req.url()).searchParams.get('scope') === 'mine')).toBe(true)
  await qa.capture('02-search')
  await expect(page.locator('.collection-count')).toHaveText('1 design')
  await thumbnail.hover()
  const preview = page.locator('.design-hover-preview:visible')
  await expect(preview).toHaveAttribute('alt', 'Glacier')
  await expect.poll(() => preview.evaluate(el => (el as HTMLImageElement).naturalWidth)).toBeGreaterThan(100)
  await qa.capture('03-project-preview')
})

test('designer returning to an empty date filter can reset and change language @designer @locale', async ({ page, qa }) => {
  const studio = await qa.signedIn('studio', 'ROLE_DESIGNER', {
    premium: { active: true, lifetime: true, expiresAt: null },
    device: { id: 31, displayName: 'Venu 3', deviceId: 'venu3' },
  })
  await page.addInitScript(origin => {
    if (location.origin === origin && !sessionStorage.getItem('qa-date-seeded')) {
      sessionStorage.setItem('qa-date-seeded', 'true')
      localStorage.setItem('wristo-studio:my-designs:search', JSON.stringify({
        publishedDateRange: ['2026-01-01', '2026-01-02'],
      }))
    }
  }, studio)
  qa.api('GET /api/dsn/products/publish/pending-list', () => [])
  qa.api('GET /api/public/platform-versions', () => ({ connectIqAppBuild: { version: '3.9.9' } }))
  const queries: URLSearchParams[] = []
  qa.api('GET /api/dsn/design/cards', req => {
    const params = new URL(req.url()).searchParams
    queries.push(params)
    const list = params.has('publishedFrom') ? [] : [{ id: 703, designUid: 'qa-703', name: 'Orbit', status: 1 }]
    return { pageNum: 1, pageSize: 12, total: list.length, pages: list.length, list }
  })
  const filtered = page.waitForResponse(res => res.url().includes('/dsn/design/cards') && res.ok())
  await page.goto(studio + '/designs')
  await (await filtered).finished()
  expect(queries.at(-1)?.has('publishedBefore')).toBe(true)
  const count = page.locator('.collection-count')
  await expect(count).toHaveText('0 designs')
  await qa.capture('01-date-empty')
  await expect(page.getByRole('dialog', { name: 'No Projects Yet' })).toBeHidden()
  await page.getByRole('button', { name: 'Reset Filters' }).click()
  await expect(page.locator('.design-item')).toContainText('Orbit')
  await expect(count).toHaveText('1 design')
  expect(queries.at(-1)?.has('publishedFrom')).toBe(false)
  expect(queries.at(-1)?.has('publishedBefore')).toBe(false)
  await page.locator('.language-button:visible').click()
  await page.getByRole('button', { name: '中文', exact: true }).click()
  await expect(count).toHaveText('1 个设计')
  await expect(page.getByRole('button', { name: '重置筛选' })).toBeVisible()
  await qa.capture('02-date-reset-zh')
  const pagination = page.locator('.my-designs .el-pagination')
  await expect(pagination).toContainText('共 1 条')
  await expect(pagination).toContainText('前往')
  await expect(pagination).not.toContainText('Go to')
  await page.reload()
  await expect(page.locator('.design-item')).toContainText('Orbit')
  await expect(pagination).toContainText('共 1 条')
  await page.locator('.language-button:visible').click()
  await page.getByRole('button', { name: 'English', exact: true }).click()
  await expect(count).toHaveText('1 design')
  await expect(pagination).toContainText('Total 1')
  await expect(pagination).toContainText('Go to')
  await qa.capture('03-date-reopen-en')
})

test('designer only sees draft details and controls after ownership is confirmed @designer @member', async ({ page, qa }) => {
  const studio = await qa.signedIn('studio', 'ROLE_DESIGNER', {
    premium: { active: true, lifetime: true, expiresAt: null },
    device: { id: 31, displayName: 'Venu 3', deviceId: 'venu3' },
  })
  const uid = 'qa-reassigned'
  const access = '/api/user/design-unlocks/' + uid
  const sharing = '/api/dsn/design/' + uid + '/sharing'
  let ownerId = 811
  qa.api('GET /api/public/platform-versions', () => ({ connectIqAppBuild: { version: '3.9.9' } }))
  qa.api('GET /api/dsn/products/publish/pending-list', () => [])
  qa.api('GET ' + access, () => ({ unlocked: false, canInstall: true, available: true }))
  qa.api('GET ' + sharing, () => ({ publiclyVisible: false, allowRemix: false, copyEligible: false }))
  qa.api('GET /api/dsn/design/uid/' + uid, () => ({
    id: 705, user: { id: ownerId, username: 'designer' }, designUid: uid, name: 'Reef Draft',
    designStatus: 'draft', cover: { url: '/screen-default.png' }, description: 'Private draft notes',
  }))
  await page.goto(studio + '/designs/' + uid)
  await dismissCustomOrder(page)
  const error = page.locator('.face-detail-page [role=alert]')
  const workspace = page.locator('.design-management')
  await expect(error).toContainText('Design not found.')
  const retry = error.getByRole('button', { name: 'Try again' })
  await retry.click({ trial: true })
  await expect(page.locator('.face-detail-page')).not.toContainText(/Reef Draft|Private draft notes/)
  await expect(workspace).toHaveCount(0)
  expect(qa.calls.map(apiPath).filter(path => path === access || path === sharing)).toEqual([])
  await qa.capture('01-other-owner')
  ownerId = 805
  await retry.click()
  await expect(page.locator('.app-title-row h1')).toHaveText('Reef Draft')
  await expect(workspace.locator('.design-card')).toBeVisible()
  const cover = page.locator('.preview-stage img')
  await expect(cover).toHaveAttribute('alt', 'Reef Draft')
  await expect.poll(() => cover.evaluate(el => (el as HTMLImageElement).naturalWidth)).toBeGreaterThan(100)
  await expect(error).toHaveCount(0)
  await expect.poll(() => qa.calls.map(apiPath).filter(path => path === access || path === sharing).sort())
    .toEqual([access, sharing].sort())
  await expect(page.locator('.design-sharing-settings .sharing-toggle').first()).toHaveAttribute('aria-checked', 'false')
  await qa.capture('02-draft-owner')
  expect(qa.calls.filter(req => apiPath(req).startsWith('/api/dsn/') && req.method() !== 'GET')).toHaveLength(0)
})

test('designer with expired membership cannot reopen projects from a cached session @designer @member', async ({ page, qa }) => {
  const studio = await qa.signedIn('studio', 'ROLE_DESIGNER', {
    premium: { active: true, lifetime: false, expiresAt: new Date(Date.now() + 86_400_000).toISOString() },
  })
  qa.api('GET /api/dsn/products/publish/pending-list', () => [])
  await page.goto(studio + '/')
  await dismissCustomOrder(page)
  qa.api('GET /api/users/info', () => ({
    id: 805, nickname: 'Alex', email: 'alex@example.test', roles: [{ roleCode: 'ROLE_DESIGNER' }],
    premium: { active: false, lifetime: false, expiresAt: new Date(Date.now() - 86_400_000).toISOString() },
  }))
  await page.locator('.choices a').filter({ hasText: 'Garmin' }).click()
  const prompt = page.getByRole('dialog').filter({ hasText: 'Design tools are available to members only' })
  await expect(prompt.getByRole('button', { name: 'Upgrade membership' })).toBeVisible()
  await qa.capture('01-expired')
  await prompt.getByRole('button', { name: 'Cancel' }).click()
  await expect(prompt).toBeHidden()
  await expect(page).toHaveURL(studio + '/')
  await expect(page.locator('.my-designs')).toHaveCount(0)
  expect(qa.calls.some(r => r.url().includes('/dsn/design/cards'))).toBe(false)
})
