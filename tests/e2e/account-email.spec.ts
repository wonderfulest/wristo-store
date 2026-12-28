import { test, expect, BusinessError } from './product.fixture'

test.use({ viewport: { width: 375, height: 812 }, hasTouch: true })

const sendPath = '/api/auth/email/send-code'
const changePath = '/api/users/change-email'

test.describe('account email', () => {
  test.beforeEach(async ({ page, qa }) => {
    const sso = await qa.site('sso')
    await page.addInitScript(origin => {
      if (location.origin === origin) localStorage.setItem('token', 'fixture-account')
    }, sso)
    qa.api('POST ' + sendPath, () => true)
    qa.api('POST ' + changePath, () => true)
    await page.clock.install()
    await page.goto(sso + '/en/change-email?email=existing%40example.test')
    await expect(page.locator('.current-email-value')).toHaveText('existing@example.test')
  })

  test('edits after a code was sent require a new code for the new address @free @device', async ({ page, qa }) => {
    const address = page.locator('#newEmail')
    const send = page.locator('.send-code-btn')
    const code = page.locator('#code')
    const submit = page.locator('.verify-btn')
    await address.fill('first@example.test')
    await send.tap()
    await expect(page.getByRole('status')).toContainText('Verification code sent')
    await code.fill('012345')
    await expect(submit).toBeEnabled()
    await address.fill('second@example.test')
    await expect(page.getByText('Verification code sent!', { exact: true })).toHaveCount(0)
    await qa.capture('01-rebind-different')
    await expect(submit).toBeDisabled()
    await expect(code).toHaveValue('')
    await expect(code).toBeDisabled()
    await expect(send).toBeDisabled()
    expect(qa.calls.filter(r => r.url().endsWith(changePath))).toHaveLength(0)
    // A background tab can miss almost every interval callback.
    await page.clock.fastForward(61_000)
    await expect(send).toBeEnabled()
    await send.tap()
    await code.fill('000321')
    await submit.tap()
    await expect(page.locator('.success-text')).toHaveText('Email changed successfully!')
    const writes = qa.calls.filter(r => r.url().endsWith(changePath))
    expect(writes).toHaveLength(1)
    expect(writes[0].postDataJSON()).toEqual({ newEmail: 'second@example.test', code: '000321' })
    expect(writes[0].headers().authorization).toBe('Bearer fixture-account')
    expect(qa.calls.filter(r => r.url().endsWith(sendPath)).map(r => r.postDataJSON().email))
      .toEqual(['first@example.test', 'second@example.test'])
    await qa.capture('02-rebind-success')
  })

  test('correcting the existing address or a short code enables the next step @free', async ({ page, qa }) => {
    const address = page.locator('#newEmail')
    await address.fill('EXISTING@example.test')
    await address.blur()
    await expect(page.locator('.input-error')).toBeVisible()
    await address.fill('new+one@example.test')
    await qa.capture('01-rebind-corrected')
    await expect(page.locator('.send-code-btn')).toBeEnabled()
    await page.locator('.send-code-btn').tap()
    const code = page.locator('#code')
    await code.fill('000')
    await code.blur()
    await expect(page.locator('.input-error')).toBeVisible()
    await code.fill('000123')
    await expect(page.locator('.verify-btn')).toBeEnabled()
    await expect(page.locator('.input-error')).toHaveCount(0)
    await address.fill('NEW+one@example.test')
    await expect(code).toHaveValue('000123')
    await expect(page.locator('.verify-btn')).toBeEnabled()
    await qa.capture('02-rebind-ready')
  })

  for (const [reason, message] of [
    ['incorrect code', 'Invalid verification code'],
    ['attempt limit', 'Too many invalid verification code attempts, please try again later'],
    ['expired session', 'Not logged in'],
  ] as const) {
    test(`account change distinguishes ${reason} @free`, async ({ page, qa }) => {
      qa.api('GET /api/sso/session', () => ({ authenticated: false }))
      let attempts = 0
      qa.api('POST ' + changePath, () => {
        attempts++
        return attempts === 1 ? new BusinessError(401, message) : true
      })
      await page.locator('#newEmail').fill('next@example.test')
      await page.locator('.send-code-btn').tap()
      await page.locator('#code').fill('111222')
      await page.locator('.verify-btn').tap()
      if (reason === 'expired session') {
        await expect(page).toHaveURL(/\/auth$/)
        expect(await page.evaluate(() => localStorage.getItem('token'))).toBeNull()
        await expect(page.locator('#email')).toBeVisible()
        await qa.capture('01-session-expired')
        expect(attempts).toBe(1)
        return
      }
      await expect(page.getByRole('alert')).toContainText(reason === 'incorrect code'
        ? 'The verification code is incorrect.' : 'Too many attempts')
      await expect(page.locator('.verify-btn')).toBeDisabled()
      await expect(page.locator('#newEmail')).toHaveValue('next@example.test')
      expect(await page.evaluate(() => localStorage.getItem('token'))).toBe('fixture-account')
      await qa.capture(reason === 'incorrect code' ? '01-code-rejected' : '01-attempt-limit')
      if (reason === 'attempt limit') return
      await page.locator('#code').fill('222111')
      await page.locator('.verify-btn').tap()
      await expect(page.locator('.success-text')).toBeVisible()
      expect(attempts).toBe(2)
      await qa.capture('02-code-retried')
    })
  }

  test('a long current email and translated controls fit a narrow screen @locale @device', async ({ page, qa }) => {
    const current = 'work.email.with-a-long-project-name+watch@example.test'
    await page.setViewportSize({ width: 320, height: 568 })
    await page.goto(await qa.site('sso') + '/de/change-email?email=' + encodeURIComponent(current))
    await expect(page.locator('.current-email-value')).toHaveText(current)
    await page.locator('#newEmail').fill('new@example.test')
    await page.locator('.send-code-btn').tap()
    await expect(page.locator('#code')).toBeEnabled()
    await page.locator('#code').fill('000123')
    await page.locator('.verify-btn').scrollIntoViewIfNeeded()
    await expect(page.locator('.verify-btn')).toBeInViewport({ ratio: 1 })
    await qa.capture('03-rebind-de')
    const picker = await page.locator('.lang-switcher .current').boundingBox()
    const address = await page.locator('#newEmail').boundingBox()
    if (picker && address) expect(picker.y + picker.height).toBeLessThanOrEqual(address.y)
    await expect(page.locator('.verify-btn')).toHaveText('Bestätigen')
    await expect(page.getByRole('status')).toHaveText('Bestätigungscode gesendet!')
  })
})

for (const region of ['sso', 'sso-cn'] as const) {
  test(`${region} blocks a mistyped address before trying to send email @new`, async ({ page, qa }) => {
    const cn = region === 'sso-cn'
    qa.api('GET /api/auth/wechat/capabilities', () => ({ website: false, officialAccount: false }))
    qa.api('GET /api/auth/xiaohongshu/capabilities', () => ({ website: false }))
    qa.api('GET /api/sso/session', () => ({ authenticated: false }))
    const context = new URLSearchParams({
      client: 'cn', redirect_uri: 'http://127.0.0.1:3008/auth/callback', state: 'b'.repeat(64),
      code_challenge: 'B'.repeat(43), code_challenge_method: 'S256',
    })
    await page.goto(await qa.site(region) + (cn ? '/register?' + context : '/en/register'))
    const address = page.locator(cn ? '#cn-email' : '#email')
    const send = page.locator(cn ? '.code-row button' : '.inside button')
    await address.fill('alex@@example.test')
    await qa.capture('01-typo-' + region)
    await expect(send).toBeDisabled()
    await address.fill('alex+trial@example.test')
    await expect(send).toBeEnabled()
    expect(qa.calls.filter(r => r.url().endsWith(sendPath))).toHaveLength(0)
  })
}
