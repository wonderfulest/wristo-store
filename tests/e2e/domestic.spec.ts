import { test, expect, BusinessError } from './product.fixture'

test.use({
  viewport: { width: 390, height: 844 }, hasTouch: true, locale: 'zh-CN',
  // Firefox supports touch and narrow layouts, but not Playwright's mobile viewport emulation.
  isMobile: async ({ browserName }, use) => { await use(browserName !== 'firefox') },
})

const points = '/api-cn/auth/miniapp/points'
const welcome = '/api/auth/domestic-welcome'

test.beforeEach(({ qa }) => {
  qa.api('GET /api-cn/public/config', () => ({}))
  qa.api('GET /api-cn/public/products/garmin-devices/list', () => [])
})

test('guest views the domestic points policy without triggering a welcome grant @new @locale', async ({ page, qa }) => {
  const cn = await qa.site('cn')
  await page.goto(cn + '/points')
  await expect(page.getByRole('link', { name: '去登录' })).toHaveAttribute('href', '/account?next=/points')
  await page.locator('.rules summary').tap()
  await expect(page.locator('.rules')).toContainText('100 积分和 50 AI 点数')
  await expect(page.locator('.rules')).toContainText('AI 点数仅在 Studio 使用')
  await expect(page.locator('.points-page')).not.toContainText(/奖励积分|Studio 积分|AI 积分/)
  await qa.capture('01-guest')
  expect(qa.calls.filter(r => r.url().includes(points) || r.url().endsWith(welcome))).toHaveLength(0)
})

test('domestic user refreshes points, cancels, then retries a redemption without losing the key @free @device', async ({ page, qa }) => {
  const cn = await qa.site('cn')
  await page.addInitScript(origin => {
    if (origin === location.origin) sessionStorage.setItem('wristo:cn:access-token', 'cn-fixture')
  }, cn)
  const item = { id: 47, kind: 'WATCHFACE', appId: 304, name: '月光', points: 80 }
  const entry = { ...item, id: 'rx47', itemId: 47, createdAt: '2026-06-03 10:00', resourceUrl: null }
  let redeemed = false
  let attempts = 0
  qa.api('GET /api/auth/me', () => ({ id: 17, email: 'alex@example.test', emailVerified: true, providers: {} }))
  qa.api('POST ' + welcome, () => true)
  qa.api('GET /api/account/entitlements', () => ({ memberships: [], bundles: [] }))
  qa.api('GET /api-cn/public/products/app/304', () => ({ ...item, images: [] }))
  qa.api('GET ' + points + '/manual-tasks', () => ({
    configs: [], unavailableKinds: [], socialUnavailable: false, submissions: { items: [], total: 0, page: 1 },
  }))
  qa.api('GET ' + points, () => ({
    _pointsRevision: redeemed ? 2 : 1, balance: redeemed ? 20 : 100, day: '2026-06-03',
    checkedIn: true, checkInPoints: 5, loginCompleted: true, loginPoints: 5,
    tutorialPoints: 5, tutorialCompleted: true, firstInstallPoints: 5, firstInstallCompleted: false,
    dailyInstallPoints: 5, dailyInstallCompleted: false, weeklyCheckInRewards: [], adPoints: 1,
    adCompletedToday: 0, adDailyLimit: 3, items: [], redemptions: redeemed ? [entry] : [],
    ledger: [
      ...(redeemed ? [{ delta: -80, description: '兑换月光', createdAt: entry.createdAt }] : []),
      { delta: 100, description: '首次登录', createdAt: '2026-06-03 09:00' },
    ],
  }))
  qa.api('GET ' + points + '/catalog', () => ({
    _pointsRevision: 1, total: 1, page: 1, pageSize: 12, pageCount: 1, items: [item],
  }))
  qa.api('POST ' + points + '/redemptions', () => {
    if (++attempts === 1) return new BusinessError(503, '服务暂时不可用')
    redeemed = true
    return { ...entry, _pointsRevision: 2 }
  })
  await page.goto(cn + '/points')
  const wallet = page.locator('.wallet strong')
  await expect(wallet).toHaveText('100')
  await qa.capture('01-balance')
  await page.getByRole('button', { name: '刷新积分' }).tap()
  await expect.poll(() => qa.calls.filter(r => r.url().endsWith(points)).length).toBe(2)
  await page.locator('.wallet-actions button').first().tap()
  const redeem = page.locator('.reward-row button')
  await redeem.tap()
  const confirmation = page.getByRole('dialog')
  await expect(confirmation).toContainText('alex@example.test')
  await expect(confirmation).toContainText('80 积分')
  await qa.capture('02-confirm')
  await confirmation.getByRole('button', { name: '取消' }).tap()
  await expect(confirmation).toBeHidden()
  expect(attempts).toBe(0)
  for (const attempt of [1, 2]) {
    await redeem.tap()
    await confirmation.getByRole('button', { name: '确认兑换' }).tap()
    await expect(confirmation).toBeHidden()
    if (attempt === 1) {
      await expect(page.getByRole('alert')).toContainText('服务暂时不可用')
      await expect(wallet).toHaveText('100')
      await qa.capture('03-retry')
    }
  }
  await expect(wallet).toHaveText('20')
  await expect(page.locator('.ledger-row')).toHaveCount(3)
  await expect(page.locator('.ledger-row a')).toHaveAttribute('href', '/activate')
  await expect(page.locator('.ledger-row > strong')).toHaveText(['-80', '+100'])
  await page.locator('.history-heading').scrollIntoViewIfNeeded()
  await qa.capture('04-redeemed')
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
  await qa.capture('05-new-balance')
  const requests = qa.calls.filter(r => r.url().endsWith(points + '/redemptions'))
  expect(requests.map(r => r.postDataJSON())).toEqual(Array(2).fill({
    itemId: 47, expectedPoints: 80, requestKey: expect.stringMatching(/^[a-f0-9-]{36}$/),
  }))
  expect(requests[1].postDataJSON()).toEqual(requests[0].postDataJSON())
  expect(qa.calls.filter(r => r.url().endsWith(points)).at(-1)?.headers()['x-wristo-points-min-revision']).toBe('2')
  expect(qa.calls.filter(r => r.url().endsWith(welcome))).toHaveLength(1)
})
