import { test, expect, BusinessError } from './product.fixture'

test.use({ viewport: { width: 375, height: 812 }, hasTouch: true, locale: 'zh-CN' })

const context = new URLSearchParams({
  client: 'cn', redirect_uri: 'http://127.0.0.1:3008/auth/callback', state: 'a'.repeat(64),
  code_challenge: 'B'.repeat(43), code_challenge_method: 'S256',
})

test.beforeEach(async ({ qa }) => {
  qa.api('GET /api/auth/wechat/capabilities', () => ({ website: false, officialAccount: false }))
  qa.api('GET /api/auth/xiaohongshu/capabilities', () => ({ website: false }))
  qa.api('GET /api/sso/session', () => ({ authenticated: false }))
})

test('domestic registration starts with email verification and keeps the login context @new @locale', async ({ page, qa }) => {
  await page.goto(await qa.site('sso-cn') + '/register?' + context)
  await expect(page.locator('#cn-email')).toBeEnabled()
  await qa.capture('01-cn-register')
  await expect(page.locator('h1')).toHaveText('注册 Wristo 账号')
  await expect(page.locator('#cn-code')).toBeVisible()
  await expect(page.getByText('未注册的邮箱验证后将自动创建账号。')).toBeVisible()
  for (const [key, value] of context) expect(new URL(page.url()).searchParams.get(key)).toEqual(value)
  await page.getByRole('button', { name: '改用密码登录' }).tap()
  await expect(page.locator('#cn-password')).toBeEditable()
  await expect(page.locator('h1')).toHaveText('登录 Wristo')
})

test('domestic email correction discards the old code and notice, retaining the resend timer @new @free', async ({ page, qa }) => {
  const send = '/api/auth/email/send-code'
  const verify = '/api/auth/email/verify-code'
  qa.api('POST ' + send, () => true)
  qa.api('POST ' + verify, () => new BusinessError(400, '验证码已过期'))
  await page.goto(await qa.site('sso-cn') + '/login?' + context)
  await expect(page.locator('#cn-password')).toBeEditable()
  await page.getByRole('button', { name: '改用邮箱验证码登录' }).tap()
  const email = page.locator('#cn-email')
  const code = page.locator('#cn-code')
  const submit = page.locator('form button.primary')
  await email.fill('first@example.test')
  await page.getByRole('button', { name: '发送验证码' }).tap()
  await expect(page.getByRole('status')).toContainText('已发送')
  await code.fill('012345')
  await expect(submit).toBeEnabled()
  await email.fill('second@example.test')
  await qa.capture('02-cn-corrected')
  await expect(code).toHaveValue('')
  await expect(page.getByRole('status')).toHaveCount(0)
  await expect(submit).toBeDisabled()
  await expect(page.getByRole('button', { name: /秒后重发/ })).toBeDisabled()
  await code.fill('098765')
  await submit.tap()
  await expect(page.getByText('验证码已过期')).toBeVisible()
  await qa.capture('03-cn-expired')
  const posts = qa.calls.filter(r => r.method() === 'POST' && [send, verify].includes(new URL(r.url()).pathname))
  expect(posts.map(r => r.postDataJSON())).toEqual([
    { email: 'first@example.test' }, { email: 'second@example.test', code: '098765' },
  ])
  expect(posts[1].headers()['x-registration-source']).toBe('cn')
  await email.fill('third@example.test')
  await expect(page.getByText('验证码已过期')).toHaveCount(0)
})
