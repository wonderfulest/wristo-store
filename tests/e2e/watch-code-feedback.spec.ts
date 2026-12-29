import { BusinessError, expect, test } from './product.fixture'

for (const path of ['activate', 'code']) {
  test('domestic ' + path + ' resets rejected watch code @device', async ({ page, qa }) => {
    const cn = await qa.site('cn')
    qa.api('GET /api-cn/public/config', () => ({}))
    qa.api('GET /api-cn/public/products/garmin-devices/list', () => [])
    if (path === 'activate') {
      await page.addInitScript(() => sessionStorage.setItem('wristo:cn:access-token', 'cn-fixture'))
      qa.api('GET /api/auth/me', () => ({ id: 17, email: 'alex@example.test', emailVerified: true, providers: {} }))
      qa.api('POST /api/auth/domestic-welcome', () => true)
      qa.api('GET /api/account/entitlements', () => ({ memberships: [], bundles: [] }))
      qa.api('POST /api-cn/trials/unlock/preview', () => new BusinessError('ACCOUNT_REJECTED', 'Check your details and try again.'))
    } else {
      qa.api('POST /api-cn/public/trials/v1/purchase', () => new BusinessError('INVALID_WATCH_CODE', '购买码无效或已过期'))
    }
    await page.goto(cn + '/' + path)
    const input = page.locator('input[inputmode=numeric]').first()
    await input.fill('012345')
    await page.locator('form button[type=submit]').first().click()
    await expect(page.locator('.watch-code-error')).toContainText('6 位解锁码')
    await expect(input).toHaveValue('')
    await expect(input).toBeFocused()
    await input.fill('0')
    await expect(page.locator('.watch-code-error')).toHaveCount(0)
  })

  test('global ' + path + ' resets rejected watch code @device', async ({ page, qa }) => {
    const api = path === 'activate' ? 'activate-purchase' : 'purchase'
    let rejection = 1001
    qa.api('POST /api/public/trials/v1/' + api, () => new BusinessError(rejection, 'invalid payment code'))
    await page.goto(await qa.site('store') + '/en/' + path)
    if (path === 'activate') await page.locator('#purchase-email').fill('alex@example.test')
    const input = page.locator(path === 'activate' ? '#activation-code' : '#watch-code')
    for (rejection of [1001, 1011, 1012, 1013, 1014, 1015]) {
      await input.fill('012345')
      await page.locator(path === 'activate' ? '.activation-btn' : '.code-form .primary').click()
      await expect(page.locator('.watch-code-error')).toContainText('Invalid watch code')
      await expect(input).toHaveValue('')
      await expect(input).toBeFocused()
      await expect(page.locator('.invalid-code .slots span')).toHaveCount(6)
      await input.fill('0')
      await expect(page.locator('.watch-code-error')).toHaveCount(0)
    }
  })
}

test('signed-in invalid code stops before checkout @device', async ({ page, qa }) => {
  const user = { id: 590, nickname: 'Sam', email: 'sam@example.test', roles: [] }
  await page.addInitScript(userInfo => {
    localStorage.setItem('wristo-user', JSON.stringify({ token: 'fixture-member', userInfo }))
  }, user)
  qa.api('GET /api/users/info', () => user)
  qa.api('POST /api/trials/check-purchase', () => new BusinessError(1001, 'invalid payment code'))
  await page.goto(await qa.site('store') + '/en/code?code=001203')
  await page.locator('.code-form .primary').click()
  await expect(page.locator('#watch-code')).toHaveValue('')
  await expect(page.locator('#watch-code')).toBeFocused()
  expect(qa.calls.some(req => req.url().endsWith('/public/trials/v1/purchase'))).toBe(false)
})
