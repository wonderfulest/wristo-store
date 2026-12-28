import type { Page } from '@playwright/test'
import { test, expect, BusinessError } from './product.fixture'

const sendPath = '/api/auth/email/send-code'
const updatePath = '/api/users/reset-password'
const recoveryPath = '/api/public/auth/reset-password'
const address = 'member@example.test'
const candidate = 'fixture-value'

async function fillForm(page: Page) {
  await page.locator('.send-code-btn').click()
  await page.locator('#code').fill('123456')
  await page.locator('#newPassword').fill(candidate)
  await page.locator('#confirmPassword').fill(candidate)
  await expect(page.locator('.submit-btn')).toBeEnabled()
}

test.describe('set account password', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true })
  test.beforeEach(async ({ page, qa }) => {
    const site = await qa.site('sso')
    qa.api('GET /api/sso/session', () => ({ authenticated: false }))
    qa.api('POST ' + sendPath, () => true)
    qa.api('POST ' + updatePath, () => true)
    await page.clock.install()
    const query = new URLSearchParams({
      mode: 'set', email: address, token: 'fixture-account', redirect_uri: site + '/en/forgot-password',
    })
    await page.goto(site + '/en/set-password?' + query)
    await expect(page.locator('.current-email-value')).toHaveText(address)
  })

  test('a corrected code and confirmation immediately re-enable save @free @device', async ({ page, qa }) => {
    const code = page.locator('#code')
    const confirm = page.locator('#confirmPassword')
    const submit = page.locator('.submit-btn')
    await page.locator('.send-code-btn').tap()
    await code.fill('123')
    await page.locator('#newPassword').fill(candidate)
    await confirm.fill(candidate)
    await expect(submit).toBeDisabled()
    await code.fill('123456')
    await expect(submit).toBeEnabled()
    await confirm.fill('different')
    await confirm.blur()
    await expect(submit).toBeDisabled()
    await confirm.fill(candidate)
    await expect(submit).toBeEnabled()
    await qa.capture('password-ready')
    await submit.tap()
    await expect(page.locator('.success-text')).toHaveText('Password set successfully!')
    const writes = qa.calls.filter(r => r.url().endsWith(updatePath))
    expect(writes).toHaveLength(1)
    expect(writes[0].headers().authorization).toBe('Bearer fixture-account')
    expect(writes[0].postDataJSON()).toEqual({ email: address, code: '123456', newPassword: candidate })
  })

  for (const [message, feedback] of [
    ['Invalid verification code', 'The verification code is incorrect.'],
    ['Too many invalid verification code attempts, please try again later', 'Too many attempts. Please try again later.'],
  ]) {
    test('retry without logout for ' + message + ' @free', async ({ page, qa }) => {
      let count = 0
      qa.api('POST ' + updatePath, () => ++count === 1 ? new BusinessError(401, message) : true)
      await fillForm(page)
      const submit = page.locator('.submit-btn')
      await submit.tap()
      await expect(page.locator('#code-error')).toHaveText(feedback, { timeout: 2500 })
      expect(await page.evaluate(() => localStorage.getItem('token'))).toBe('fixture-account')
      await expect(submit).toBeDisabled()
      await qa.capture('password-retry')
      await page.locator('#code').fill('654321')
      await submit.tap()
      await expect(page.locator('.success-text')).toBeVisible()
      expect(count).toBe(2)
    })
  }

  test('resend after a suspended tab invalidates the previous code @free', async ({ page, qa }) => {
    await fillForm(page)
    const send = page.locator('.send-code-btn')
    await page.clock.fastForward(61_000)
    await expect(send).toBeEnabled({ timeout: 2000 })
    await send.tap()
    await expect(page.locator('#code')).toHaveValue('')
    await expect(page.locator('.submit-btn')).toBeDisabled()
    expect(qa.calls.filter(r => r.url().endsWith(sendPath))).toHaveLength(2)
  })

  test('switching language keeps the same pending form, code and cooldown @locale', async ({ page, qa }) => {
    await fillForm(page)
    await page.locator('.lang-switcher .current').click()
    await page.locator('.lang-switcher .option', { hasText: 'Deutsch' }).click()
    await expect(page).toHaveURL(/\/de\/set-password\?/)
    await expect(page.locator('#code')).toHaveValue('123456')
    await expect(page.locator('#newPassword')).toHaveValue(candidate)
    await expect(page.locator('.send-code-btn')).toBeDisabled()
    await page.locator('.submit-btn').tap()
    await expect(page.locator('.success-text')).toContainText('Passwort')
    expect(qa.calls.filter(r => r.url().endsWith(sendPath))).toHaveLength(1)
    await page.clock.fastForward(3000)
    await expect(page).toHaveURL(/\/en\/forgot-password$/)
  })

  test('real session expiration returns to sign in @free', async ({ page, qa }) => {
    qa.api('POST ' + updatePath, () => new BusinessError(401, 'Not logged in'))
    await fillForm(page)
    await page.locator('.submit-btn').tap()
    await expect(page).toHaveURL(/\/auth$/)
    expect(await page.evaluate(() => localStorage.getItem('token'))).toBeNull()
  })

  test('do not send a pending form after switching accounts @free', async ({ page, qa }) => {
    await fillForm(page)
    await page.evaluate(() => localStorage.setItem('token', 'other-account'))
    await page.locator('form').dispatchEvent('submit')
    await expect(page.locator('.submit-btn')).toBeDisabled({ timeout: 2000 })
    expect(qa.calls.filter(r => r.url().endsWith(updatePath))).toHaveLength(0)
  })

  test('late success cannot redirect a different account @free', async ({ page, qa }) => {
    let release!: (ok: boolean) => void
    const reply = new Promise<boolean>(resolve => { release = resolve })
    qa.api('POST ' + updatePath, () => reply)
    await fillForm(page)
    const form = page.locator('.set-password-form')
    await form.dispatchEvent('submit')
    await expect.poll(() => qa.calls.filter(r => r.url().endsWith(updatePath)).length).toBe(1)
    await form.dispatchEvent('submit')
    await page.evaluate(() => localStorage.setItem('token', 'other-account'))
    const received = page.waitForResponse(response => response.url().endsWith(updatePath))
    release(true)
    await received
    await page.clock.fastForward(3000)
    await expect(page).toHaveURL(/\/set-password\?/)
    await expect(page.locator('.success-text')).toHaveCount(0)
    expect(qa.calls.filter(r => r.url().endsWith(updatePath))).toHaveLength(1)
  })
})

test('invalid recovery link directs to a fresh request, never submits @free', async ({ page, qa }) => {
  const site = await qa.site('sso')
  qa.api('GET ' + recoveryPath + '/validate', () => false)
  qa.api('POST ' + recoveryPath + '/request', () => true)
  await page.goto(site + '/en/reset-password?token=expired')
  await expect(page.locator('.reset-error')).toContainText('invalid or has expired')
  await expect(page.locator('.reset-form')).toHaveCount(0)
  await page.locator('.reset-error a').click()
  await expect(page).toHaveURL(/\/en\/forgot-password$/)
  const email = page.locator('#email')
  await email.fill('a@b@example.test')
  await email.blur()
  await expect(page.locator('.input-error')).toBeVisible({ timeout: 2000 })
  await email.fill(address)
  await expect(page.locator('.input-error')).toHaveCount(0)
  await page.locator('.forgot-btn').click()
  await expect(page.getByRole('status')).toBeVisible()
  const calls = qa.calls.filter(req => req.method() === 'POST')
  expect(calls).toHaveLength(1)
  expect(calls[0].postDataJSON()).toMatchObject({ email: address, chinaSso: false })
  await qa.capture('password-recovery-request')
})

test('the original recovery email returns to its own login context @free', async ({ page, qa }) => {
  const site = await qa.site('sso')
  qa.api('GET /api/sso/session', () => ({ authenticated: false }))
  qa.api('POST ' + recoveryPath + '/request', () => true)
  qa.api('GET ' + recoveryPath + '/validate', () => true)
  qa.api('POST ' + recoveryPath + '/submit', () => true)
  const requests = []
  for (const [client, state] of [['store', 'a'.repeat(64)], ['studio', 'b'.repeat(64)]]) {
    const query = new URLSearchParams({ client, state, force_login: '1', token: 'discard' })
    await page.goto(site + '/en/forgot-password?' + query)
    await page.locator('#email').fill(address)
    await page.locator('.forgot-btn').click()
    await expect(page.getByRole('status')).toBeVisible()
    const body = qa.calls.filter(r => r.url().endsWith(recoveryPath + '/request')).at(-1)!.postDataJSON()
    expect(body.flowId).toMatch(/^[a-f0-9]{64}$/)
    requests.push(body.flowId)
  }
  expect(requests[0]).not.toBe(requests[1])
  await page.goto(site + '/en/reset-password?token=valid-link&flow=' + requests[0])
  await page.locator('#password').fill(candidate)
  await page.locator('#confirmPassword').fill('does-not-match')
  await page.locator('.reset-btn').click()
  await expect(page.locator('.input-error')).toBeVisible()
  await page.locator('#confirmPassword').fill(candidate)
  await expect(page.locator('.input-error')).toHaveCount(0)
  await page.locator('.reset-btn').click()
  await expect(page.locator('#email')).toBeVisible()
  const destination = new URL(page.url())
  expect(destination.pathname).toBe('/en/auth')
  expect(Object.fromEntries(destination.searchParams)).toEqual({ client: 'store', state: 'a'.repeat(64), force_login: '1' })
  const writes = qa.calls.filter(r => r.url().endsWith(recoveryPath + '/submit'))
  expect(writes).toHaveLength(1)
  expect(writes[0].postDataJSON()).toEqual({ token: 'valid-link', newPassword: candidate })
  expect(writes[0].headers().authorization).toBeUndefined()
  const saved = await page.evaluate(() => JSON.stringify(localStorage))
  expect(saved).not.toContain(requests[0])
  expect(saved).toContain(requests[1])
})

test('a link consumed after validation offers a new request @free', async ({ page, qa }) => {
  const site = await qa.site('sso')
  let valid = true
  qa.api('GET ' + recoveryPath + '/validate', () => valid)
  qa.api('POST ' + recoveryPath + '/submit', () => {
    valid = false
    return new BusinessError(400, 'Reset token is invalid or has expired')
  })
  await page.goto(site + '/en/reset-password?token=consumed')
  await page.locator('#password').fill(candidate)
  await page.locator('#confirmPassword').fill(candidate)
  await page.locator('.reset-btn').click()
  await expect(page.locator('.reset-error a')).toBeVisible()
  expect(qa.calls.filter(r => r.url().includes(recoveryPath + '/validate'))).toHaveLength(2)
  expect(qa.calls.filter(r => r.url().endsWith(recoveryPath + '/submit'))).toHaveLength(1)
})

test('an unfinished reset cannot navigate a user away from sign in @free', async ({ page, qa }) => {
  const site = await qa.site('sso')
  let finish!: (ok: boolean) => void
  const reply = new Promise<boolean>(resolve => { finish = resolve })
  qa.api('GET /api/sso/session', () => ({ authenticated: false }))
  qa.api('GET ' + recoveryPath + '/validate', () => true)
  qa.api('POST ' + recoveryPath + '/submit', () => reply)
  await page.goto(site + '/en/reset-password?token=in-flight')
  await page.locator('#password').fill(candidate)
  await page.locator('#confirmPassword').fill(candidate)
  await page.locator('.reset-btn').click()
  await expect(page.locator('#password')).toBeDisabled()
  await page.locator('.reset-form').dispatchEvent('submit')
  await page.locator('.register-tip a').click()
  await expect(page.locator('#email')).toBeVisible()
  await page.locator('#email').fill(address)
  const received = page.waitForResponse(response => response.url().endsWith(recoveryPath + '/submit'))
  finish(true)
  await received
  await expect(page.locator('#email')).toHaveValue(address)
  await expect(page.locator('.el-message--success')).toHaveCount(0)
  expect(qa.calls.filter(r => r.url().endsWith(recoveryPath + '/submit'))).toHaveLength(1)
})

test('language menu and account forms stay separate on a narrow phone @device @locale', async ({ page, qa }) => {
  await page.setViewportSize({ width: 320, height: 568 })
  const site = await qa.site('sso')
  qa.api('GET ' + recoveryPath + '/validate', () => true)
  for (const form of ['set-password', 'change-email', 'forgot-password', 'reset-password']) {
    await page.goto(site + '/de/' + form + '?token=fixture&email=' + encodeURIComponent('long-address-member-for-the-project@example.test'))
    await expect(page.locator('form')).toBeVisible()
    await expect(page.locator('h1,h2').first()).toHaveText({
      'set-password': 'Passwort ändern',
      'change-email': 'E-Mail-Adresse ändern',
      'forgot-password': 'Passwort vergessen?',
      'reset-password': 'Passwort zurücksetzen',
    }[form]!)
    await page.locator('.brand-logo').evaluate((el: HTMLImageElement) => el.decode())
    await qa.capture('narrow-' + form)
    const menu = await page.locator('.lang-switcher').boundingBox()
    const logo = await page.locator('.brand-logo').boundingBox()
    expect.soft(menu!.y + menu!.height, form).toBeLessThanOrEqual(logo!.y)
    expect.soft(await page.evaluate(() => document.documentElement.scrollWidth), form).toBeLessThanOrEqual(320)
  }
})

test('email change success does not navigate after another account takes over @free', async ({ page, qa }) => {
  const site = await qa.site('sso')
  qa.api('POST ' + sendPath, () => true)
  qa.api('POST /api/users/change-email', () => true)
  await page.clock.install()
  const query = new URLSearchParams({ token: 'first', email: address, redirect_uri: site + '/en/forgot-password' })
  await page.goto(site + '/en/change-email?' + query)
  await page.locator('#newEmail').fill('changed@example.test')
  await page.locator('.send-code-btn').click()
  await page.locator('#code').fill('123456')
  await page.locator('.verify-btn').click()
  await expect(page.locator('.success-hint')).toBeVisible()
  await page.evaluate(() => localStorage.setItem('token', 'second'))
  await page.clock.fastForward(3000)
  await expect(page).toHaveURL(/\/change-email\?/)
  await expect(page.locator('.success-hint')).toHaveCount(0)
})
