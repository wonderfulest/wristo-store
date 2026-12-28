import type { Page } from '@playwright/test'
import { test, expect, BusinessError } from './product.fixture'

const sessionPath = '/api/sso/session'
const passwordPath = '/api/public/auth/login/email'
const exchange = '/api/sso/login'
const loggedIn = { token: 'manual', userInfo: { id: 321, email: 'manual@example.test' } }
const target = (origin: string) => origin + '/en/auth?' + new URLSearchParams({
  client: 'store', redirect_uri: origin + '/en/forgot-password', state: 's'.repeat(64),
})
const gate = <T>() => {
  let reply!: (value: T) => void
  const pending = new Promise<T>(resolve => { reply = resolve })
  return { pending, reply }
}

async function submit(page: Page) {
  await page.locator('#email').fill('manual@example.test')
  await page.locator('#password').fill('test-form-value')
  await page.locator('.submit').click()
}

test.describe('SSO sign in', () => {
  test.beforeEach(async ({ qa }) => {
    qa.api('GET ' + sessionPath, () => ({ authenticated: false }))
    qa.api('POST ' + passwordPath, () => loggedIn)
    qa.api('POST ' + exchange, () => 'new-code')
  })

  for (const scenario of ['new account', 'leaving the form']) {
    test('a late password response is discarded after ' + scenario + ' @free', async ({ page, qa }) => {
      const pending = gate<typeof loggedIn>()
      qa.api('POST ' + passwordPath, () => pending.pending)
      await page.goto(target(await qa.site('sso')))
      await submit(page)
      await expect.poll(() => qa.calls.filter(req => req.url().endsWith(passwordPath)).length).toBe(1)
      await page.locator('form').dispatchEvent('submit')
      if (scenario === 'new account') {
        await page.evaluate(() => {
          localStorage.setItem('token', 'new-user')
          localStorage.setItem('userInfo', JSON.stringify({ id: 555 }))
        })
      } else {
        await page.locator('.row a').click()
        await expect(page.locator('.forgot-form')).toBeVisible()
      }
      const request = page.waitForResponse(r => r.url().endsWith(passwordPath))
      pending.reply(loggedIn)
      await (await request).finished()
      if (scenario === 'new account') await expect(page.locator('.submit')).toBeEnabled()
      else await page.evaluate(() => new Promise(requestAnimationFrame))
      expect(await page.evaluate(() => localStorage.getItem('token'))).toBe(scenario === 'new account' ? 'new-user' : null)
      expect(qa.calls.filter(req => req.url().endsWith(passwordPath))).toHaveLength(1)
      expect(qa.calls.filter(req => req.url().endsWith(exchange))).toHaveLength(0)
    })
  }

  test('a slow automatic session check yields to manual sign in @free', async ({ page, qa }) => {
    const probe = gate<object>()
    const login = gate<typeof loggedIn>()
    qa.api('GET ' + sessionPath, () => probe.pending)
    qa.api('POST ' + passwordPath, () => login.pending)
    qa.api('POST ' + exchange, r => r.headers().authorization === 'Bearer manual' ? 'manual-code' : 'old-code')
    await page.goto(target(await qa.site('sso')))
    await submit(page)
    await expect.poll(() => qa.calls.some(r => r.url().endsWith(passwordPath))).toBe(true)
    const response = page.waitForResponse(r => r.url().endsWith(sessionPath))
    probe.reply({ authenticated: true, userId: 100 })
    await (await response).finished()
    login.reply(loggedIn)
    await expect(page).toHaveURL(/\/forgot-password\?code=manual-code&state=/, { timeout: 2000 })
    expect(qa.calls.filter(req => req.url().endsWith(exchange))).toHaveLength(1)
    expect(await page.evaluate(() => localStorage.getItem('token'))).toBe('manual')
  })

  test('a pending SSO code cannot redirect after the session changes @free', async ({ page, qa }) => {
    const issue = gate<string>()
    qa.api('POST ' + exchange, () => issue.pending)
    await page.goto(target(await qa.site('sso')))
    await submit(page)
    await expect.poll(() => qa.calls.some(r => r.url().endsWith(exchange))).toBe(true)
    await page.evaluate(() => localStorage.setItem('token', 'someone-else'))
    issue.reply('previous-code')
    await expect(page.locator('.submit')).toBeEnabled({ timeout: 2000 })
    await expect(page).toHaveURL(/\/auth\?/)
    expect(await page.evaluate(() => localStorage.getItem('token'))).toBe('someone-else')
  })

  test('a malformed successful response cannot clear the active session or issue a code @free', async ({ page, qa }) => {
    qa.api('POST ' + passwordPath, () => ({}))
    await page.goto(target(await qa.site('sso')))
    await page.evaluate(() => localStorage.setItem('token', 'current'))
    await submit(page)
    await expect(page.locator('.el-message--error')).toHaveCount(1, { timeout: 2000 })
    await expect(page).toHaveURL(/\/auth\?/)
    expect(await page.evaluate(() => localStorage.getItem('token'))).toBe('current')
    expect(qa.calls.filter(r => r.url().endsWith(exchange))).toHaveLength(0)
  })

  test('a rejected login permits retry and never signs out the current user @free', async ({ page, qa }) => {
    let count = 0
    qa.api('POST ' + passwordPath, () => ++count === 1 ? new BusinessError(401, 'Incorrect password') : loggedIn)
    await page.goto(target(await qa.site('sso')))
    await page.evaluate(() => localStorage.setItem('token', 'current'))
    await submit(page)
    await expect(page.locator('.el-message--error')).toHaveCount(1)
    expect(await page.evaluate(() => localStorage.getItem('token'))).toBe('current')
    await page.locator('.submit').click()
    await expect(page).toHaveURL(/\/forgot-password\?code=new-code&state=/)
    expect(count).toBe(2)
  })

  test('corrupt cached profile does not prevent a fresh sign in @free', async ({ page, qa }) => {
    const site = await qa.site('sso')
    await page.addInitScript(() => { if (!localStorage.getItem('token')) localStorage.setItem('userInfo', '{') })
    await page.goto(target(site))
    await expect(page.locator('#email')).toBeVisible({ timeout: 2000 })
    await submit(page)
    await expect(page).toHaveURL(/\/forgot-password\?code=new-code&state=/)
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem('userInfo') || '{}')?.id)).toBe(321)
  })
})
