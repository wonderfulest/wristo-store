import { test, expect, BusinessError } from './product.fixture'

const pause = '/api/v1/user/subscriptions/pause-with-reason'
const profilePath = '/api/users/info'
const plan = {
  status: 'active', name: 'Wristo Premium', planCode: 'store_premium_yearly', paddleSubId: 'sub_test',
  startTime: '2026-01-01T00:00:00', endTime: '2031-01-01T00:00:00',
  discountPrice: 12.99, originalPrice: 19.99, currencyCode: 'USD',
}
const account = {
  id: 805, nickname: 'Alex', roles: [], subscription: plan,
  premium: { active: true, lifetime: false, expiresAt: plan.endTime },
}

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true })
test.beforeEach(async ({ qa }) => {
  await qa.signedIn('store', 'ROLE_USER', account)
  qa.api('GET /api/public/purchase/bundles', () => [])
  qa.api('GET /api/public/subscription/plans/active', () => [])
})

test('legacy plan link preserves language, query and hash @free', async ({ page, qa }) => {
  const store = await qa.site('store')
  await page.goto(store + '/zh/subscription?src=account#plans')
  await expect(page).toHaveURL(store + '/zh/membership?src=account#plans')
  await expect(page.locator('.plans')).toContainText('管理 Paddle 订阅')
  expect(qa.calls.filter(req => req.url().includes('/plans/active'))).toHaveLength(0)
  await page.getByRole('link', { name: '订阅管理', exact: true }).tap()
  await expect(page).toHaveURL(store + '/zh/subscription-management')
})

test('Paddle cancellation is separate from pause and no change is made before confirmation @free', async ({ page, qa }) => {
  const store = await qa.site('store')
  await page.goto(store + '/en/subscription-management')
  await expect(page.locator('.subscription-details')).toContainText('Annual')
  await page.getByRole('button', { name: 'Manage renewal' }).tap()
  await expect(page).toHaveURL(store + '/en/subscription-cancel')
  const portal = page.getByRole('link', { name: 'Cancel in Paddle' })
  await expect(portal).toHaveAttribute('href', /^https:\/\/customer-portal\.paddle\.com\//)
  await expect(portal).toHaveAttribute('rel', /noopener/)
  await qa.capture('manage-renewal')
  await page.getByRole('radio', { name: 'Other' }).check()
  await page.locator('textarea').fill('Away until summer')
  await page.locator('.pause-button').tap()
  await expect(page.getByRole('dialog')).toContainText('Pause')
  await page.getByRole('button', { name: 'Keep current plan' }).tap()
  expect(qa.calls.filter(r => r.url().endsWith(pause))).toHaveLength(0)
  let respond!: (value: object) => void
  const reply = new Promise<object>(resolve => { respond = resolve })
  qa.api('POST ' + pause, () => reply)
  await page.locator('.pause-button').tap()
  await page.getByRole('dialog').getByRole('button', { name: 'Confirm pause' }).tap()
  await expect.poll(() => qa.calls.some(req => req.url().endsWith(pause))).toBe(true)
  await expect(page.locator('.pause-button')).toBeDisabled()
  const scheduled = { ...plan, scheduledChangeAction: 'pause', scheduledChangeEffectiveAt: plan.endTime }
  qa.api('GET ' + profilePath, () => ({ ...account, subscription: scheduled }))
  respond(scheduled)
  await expect(page).toHaveURL(store + '/en/subscription-management')
  await expect(page.locator('.schedule-notice')).toContainText('Pause scheduled')
  const changes = qa.calls.filter(r => r.url().endsWith(pause))
  expect(changes).toHaveLength(1)
  expect(changes[0].postDataJSON()).toEqual({ paddleSubId: 'sub_test', remark: 'Away until summer' })
  expect(changes[0].headers().authorization).toBe('Bearer fixture-user')
  await qa.capture('schedule-confirmed')
})

for (const outcome of ['declined', 'stale', 'missing schedule', 'resume scheduled', 'invalid date']) {
  test('no pause confirmation after ' + outcome + ' @free', async ({ page, qa }) => {
    qa.api('POST ' + pause, () => outcome === 'declined'
      ? new BusinessError(409, 'Plan changed') : outcome === 'stale'
        ? { ...plan, scheduledChangeAction: 'pause', scheduledChangeEffectiveAt: plan.endTime, paddleSubId: 'sub_other' }
        : outcome === 'resume scheduled'
          ? { ...plan, status: 'paused', scheduledChangeAction: 'resume', scheduledChangeEffectiveAt: plan.endTime }
          : outcome === 'invalid date' ? { ...plan, scheduledChangeAction: 'pause', scheduledChangeEffectiveAt: 'unknown' }
            : plan)
    await page.goto(await qa.site('store') + '/en/subscription-cancel')
    await page.getByRole('radio', { name: 'Too expensive' }).check({ timeout: 2000 })
    await page.locator('.pause-button').click()
    await page.getByRole('button', { name: 'Confirm pause' }).click()
    await expect(page.locator('.pause-error')).toBeVisible()
    await expect(page.locator('.el-message')).toHaveCount(0, { timeout: 300 })
    await expect(page.locator('.pause-button')).toBeEnabled()
    await expect(page).toHaveURL(/\/en\/subscription-cancel$/)
    expect(qa.calls.filter(r => r.url().endsWith(pause))).toHaveLength(1)
  })
}

test('leaving during a pause request prevents stale navigation @free', async ({ page, qa }) => {
  const store = await qa.site('store')
  let resolve!: (value: object) => void
  const reply = new Promise<object>(done => { resolve = done })
  qa.api('POST ' + pause, () => reply)
  await page.goto(store + '/en/subscription-cancel')
  await page.locator('.pause-button').click()
  await page.getByRole('button', { name: 'Confirm pause' }).click()
  await expect.poll(() => qa.calls.some(req => req.url().endsWith(pause))).toBe(true)
  await page.getByRole('link', { name: 'Back to subscription' }).click()
  await expect(page.locator('.subscription-details')).toBeVisible()
  await page.getByRole('button', { name: 'Manage renewal' }).click()
  const received = page.waitForResponse(response => response.url().endsWith(pause))
  resolve({ ...plan, scheduledChangeAction: 'pause', scheduledChangeEffectiveAt: plan.endTime })
  await received
  await page.evaluate(() => new Promise<void>(done => requestAnimationFrame(() => requestAnimationFrame(() => done()))))
  await expect(page).toHaveURL(store + '/en/subscription-cancel')
  await expect(page.locator('.pause-button')).toBeEnabled()
})

for (const [label, subscription] of [
  ['non-Paddle plan', { ...plan, paddleSubId: '', planCode: 'apple_premium' }],
  ['scheduled cancellation', { ...plan, scheduledChangeAction: 'cancel', scheduledChangeEffectiveAt: plan.endTime }],
  ['paused', { ...plan, status: 'paused' }],
  ['trial', { ...plan, status: 'trialing' }],
] as const) {
  test('do not pause a ' + label + ' @free @device', async ({ page, qa }) => {
    await page.setViewportSize({ width: 320, height: 640 })
    qa.api('GET ' + profilePath, () => ({ ...account, subscription }))
    await page.goto(await qa.site('store') + '/zh/subscription-cancel')
    await expect(page.locator('.subscription-cancel')).toBeVisible()
    await expect(page.locator('input[type=radio]')).toHaveCount(0)
    await expect(page.locator('.pause-button')).toHaveCount(0)
    await expect(page.locator('.portal-link')).toHaveCount(subscription.paddleSubId ? 1 : 0)
    expect(qa.calls.filter(r => r.url().endsWith(pause))).toHaveLength(0)
    await qa.capture('plan-without-pause')
  })
}
