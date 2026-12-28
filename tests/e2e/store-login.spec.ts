import { test, expect, BusinessError } from './product.fixture'

const endpoint = '/api/public/sso/token'
const info = '/api/users/info'
const back = '/en/terms-and-conditions'
const pending = 'wristo:sso:return-path'
const previous = { token: 'old-account', userInfo: { id: 101, roles: [], nickname: 'Earlier' } }
const profile = { id: 202, roles: [], nickname: 'Later', email: 'later@example.test' }

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true })
test.beforeEach(async ({ page, qa }) => {
  const store = await qa.site('store')
  await qa.site('sso')
  await page.addInitScript(({ store, previous, pending, back }) => {
    if (location.origin === store && !sessionStorage.getItem('cb-seeded')) {
      sessionStorage.setItem('cb-seeded', '1')
      localStorage.setItem('wristo-user', JSON.stringify(previous))
      sessionStorage.setItem(pending, back)
    }
  }, { store, previous, pending, back })
  qa.api('POST ' + endpoint, () => ({ accessToken: 'new-account', expiresIn: 3600 }))
  qa.api('GET ' + info, () => profile)
  qa.api('GET /api/sso/session', () => ({ authenticated: false }))
})

test('only one profile lookup, under the exchanged session, before returning to Store @free', async ({ page, qa }) => {
  const store = await qa.site('store')
  await page.goto(store + '/auth/callback?code=example')
  await expect(page).toHaveURL(store + back)
  const exchange = qa.calls.filter(r => r.url().endsWith(endpoint))
  expect(exchange).toHaveLength(1)
  expect(exchange[0].headers().authorization).toBeUndefined()
  expect(exchange[0].postDataJSON()).toEqual({ code: 'example', clientId: 'store', redirectUri: store + '/auth/callback' })
  const reads = qa.calls.filter(r => new URL(r.url()).pathname === info)
  expect(reads).toHaveLength(1)
  expect(reads[0].headers().authorization).toBe('Bearer new-account')
  expect(new URL(reads[0].url()).searchParams.get('populate')?.split(',').sort()).toEqual(['devices', 'premium', 'roles', 'subscription'])
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('wristo-user') || '{}'))
  expect(saved.token).toBe('new-account')
  expect(saved.userInfo.id).toBe(202)
  expect(await page.evaluate(key => sessionStorage.getItem(key), pending)).toBeNull()
})

for (const reason of ['malformed code', 'invalid exchange', 'empty token', 'profile error', 'empty profile']) {
  test('Store callback retains the earlier account and return URL after ' + reason + ' @free', async ({ page, qa }) => {
    if (reason === 'invalid exchange') qa.api('POST ' + endpoint, () => new BusinessError(400, 'Invalid exchange'))
    if (reason === 'empty token') qa.api('POST ' + endpoint, () => ({ accessToken: '' }))
    if (reason === 'profile error') qa.api('GET ' + info, () => new BusinessError(401, 'Login failed'))
    if (reason === 'empty profile') qa.api('GET ' + info, () => null)
    const store = await qa.site('store')
    const url = store + '/auth/callback?code=example' + (reason === 'malformed code' ? '&code=duplicate' : '')
    await page.goto(url)
    const retry = page.locator('.auth-callback button')
    await expect(retry).toBeEnabled({ timeout: 2500 })
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('wristo-user') || '{}'))
    expect(saved.token).toBe('old-account')
    expect(saved.userInfo.id).toBe(101)
    expect(await page.evaluate(key => sessionStorage.getItem(key), pending)).toBe(back)
    expect(qa.calls.filter(r => r.url().endsWith(endpoint))).toHaveLength(reason === 'malformed code' ? 0 : 1)
    expect(qa.calls.filter(r => new URL(r.url()).pathname === info)).toHaveLength(reason.includes('profile') ? 1 : 0)
    await expect(page.locator('.el-message')).toHaveCount(0, { timeout: 300 })
    await qa.capture('callback-retry')
    await retry.tap()
    await expect(page).toHaveURL(new RegExp('^' + await qa.site('sso') + '/(?:en/)?auth[?]'))
    await expect(page.locator('#email')).toBeVisible()
  })
}
