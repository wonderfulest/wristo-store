import { test, expect } from './product.fixture'

const context = new URLSearchParams({
  client: 'cn', redirect_uri: 'http://127.0.0.1:3008/auth/callback', state: 'a'.repeat(64),
  code_challenge: 'B'.repeat(43), code_challenge_method: 'S256',
})
const sessionPath = '/api/sso/session'
const passwordPath = '/api/public/auth/login/email'
const exchange = '/api/sso/login'
const send = '/api/auth/email/send-code'

test.use({ locale: 'zh-CN', viewport: { width: 375, height: 812 }, hasTouch: true })
test.beforeEach(async ({ qa }) => {
  qa.api('GET /api/auth/wechat/capabilities', () => ({ website: false, officialAccount: false }))
  qa.api('GET /api/auth/xiaohongshu/capabilities', () => ({ website: false }))
  qa.api('GET ' + sessionPath, () => ({ authenticated: false }))
})

test('an explicit fresh sign-in skips a cached domestic session @free', async ({ page, qa }) => {
  await page.goto(await qa.site('sso-cn') + '/login?' + context + '&force_login=1')
  await expect(page.locator('#cn-password')).toBeEnabled()
  expect(qa.calls.some(r => r.url().endsWith(sessionPath))).toBe(false)
  expect(qa.calls.some(r => r.url().endsWith(exchange))).toBe(false)
})

for (const phase of ['restore', 'password']) {
  test('domestic ' + phase + ' cannot issue a code after opening password recovery @free', async ({ page, qa }) => {
    let done!: (value: object) => void
    const pending = new Promise<object>(resolve => { done = resolve })
    const path = phase === 'restore' ? sessionPath : passwordPath
    qa.api((phase === 'restore' ? 'GET ' : 'POST ') + path, () => pending)
    qa.api('POST ' + exchange, () => 'obsolete')
    await page.goto(await qa.site('sso-cn') + '/auth?' + context)
    if (phase === 'password') {
      await page.locator('#cn-email').fill('member@example.test')
      await page.locator('#cn-password').fill('fixture-value')
      await page.locator('form .primary').tap()
    }
    await expect.poll(() => qa.calls.some(req => req.url().endsWith(path))).toBe(true)
    await page.locator('.forgot-link').click()
    await expect(page.locator('.forgot-form')).toBeVisible()
    const received = page.waitForResponse(res => res.url().endsWith(path))
    done(phase === 'restore' ? { authenticated: true } : { token: 'obsolete' })
    await (await received).finished()
    await page.evaluate(() => new Promise(requestAnimationFrame))
    await expect(page).toHaveURL(/\/forgot-password\?/)
    expect(qa.calls.some(r => r.url().endsWith(exchange))).toBe(false)
  })
}

test('a rejected domestic send must not start a cooldown and a successful resend clears the old code @free', async ({ page, qa }) => {
  let attempts = 0
  qa.api('POST ' + send, () => ++attempts > 1)
  await page.clock.install()
  await page.goto(await qa.site('sso-cn') + '/register?' + context)
  await page.locator('#cn-email').fill('member@example.test')
  await page.locator('#cn-code').fill('123456')
  const button = page.locator('.code-row button')
  await button.tap()
  await expect(page.getByRole('alert')).toBeVisible({ timeout: 2000 })
  await expect(page.getByRole('status')).toHaveCount(0)
  await expect(button).toBeEnabled()
  await button.tap()
  await expect(page.getByRole('status')).toBeVisible()
  await expect(page.locator('#cn-code')).toHaveValue('')
  await page.locator('#cn-code').fill('123456')
  await page.clock.fastForward(61_000)
  await button.tap()
  await expect(page.locator('#cn-code')).toHaveValue('')
  expect(attempts).toBe(3)
})

test('an empty authorization code leaves domestic sign in available for retry @free', async ({ page, qa }) => {
  qa.api('POST ' + passwordPath, () => ({ token: 'fake' }))
  qa.api('POST ' + exchange, () => ' ')
  await page.goto(await qa.site('sso-cn') + '/auth?' + context)
  await page.locator('#cn-email').fill('member@example.test')
  await page.locator('#cn-password').fill('fixture-value')
  await page.locator('form .primary').tap()
  await expect(page.getByRole('alert')).toContainText('登录失败', { timeout: 2000 })
  await expect(page.locator('#cn-password')).toBeEditable()
  await expect(page.locator('#cn-password')).toHaveValue('')
  expect(qa.calls.filter(r => r.url().endsWith(exchange))).toHaveLength(1)
})
