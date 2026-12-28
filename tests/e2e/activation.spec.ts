import { test, expect } from './product.fixture'

const endpoint = '/api/public/trials/v1/activate-purchase'

test('paid customer can recover from a device limit and retry activation @paid', async ({ page, qa }) => {
  let attempt = 0
  qa.api('POST ' + endpoint, () => ++attempt === 1
    ? { isPurchase: false, reason: 'SINGLE_DEVICE_LIMIT' }
    : { isPurchase: true, purchase: { appId: 304 } })
  await page.goto(await qa.site('store') + '/en/activate?code=012345')
  const submit = page.locator('.activation-btn')
  await expect(page.locator('#activation-code')).toHaveValue('012345')
  await expect(submit).toBeDisabled()
  await page.locator('#purchase-email').fill('alex@example.test')
  await submit.click()
  await expect(page.locator('.manage-activations')).toHaveAttribute('href', '/en/user/activation-records')
  await qa.capture('01-device-limit')
  await submit.click()
  await expect(page.locator('.activation-form .success-message')).toBeVisible()
  await expect(page.locator('.manage-activations')).toHaveCount(0)
  expect(qa.calls.filter(req => req.url().endsWith(endpoint)).map(req => req.postDataJSON()))
    .toEqual(Array(2).fill({ email: 'alex@example.test', code: '012345' }))
  await qa.capture('02-activated')
})

test('invalid activation link must not silently select a different watch code @paid', async ({ page, qa }) => {
  const store = await qa.site('store')
  await page.setViewportSize({ width: 320, height: 568 })
  for (const query of ['0123456', '01x2345', '012&code=345']) {
    await page.goto(store + '/zh/activate?code=' + query)
    await page.locator('#purchase-email').fill('alex@example.test')
    await qa.capture('invalid-' + query.replace(/[^0-9a-z]/g, '-'))
    await expect(page.locator('#activation-code')).toHaveValue('')
    await expect(page.locator('.activation-btn')).toBeDisabled()
  }
  await page.goto(store + '/zh/activate?code=012-345')
  await expect(page.locator('#activation-code')).toHaveValue('012345')
  expect(qa.calls.filter(req => req.url().endsWith(endpoint))).toHaveLength(0)
})

const purchase = '/api/public/trials/v1/purchase'

for (const [path, field, api] of [
  ['activate', '#activation-code', endpoint], ['code', '#watch-code', purchase],
] as const) {
  test(`${path} never submits a stale watch code after a rejected replacement paste @paid @device`, async ({ page, qa }) => {
    const requests: string[] = []
    qa.api('POST ' + api, req => {
      requests.push(req.postDataJSON().code)
      return path === 'activate' ? { isPurchase: true, purchase: { appId: 304 } } : { activated: true }
    })
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto(await qa.site('store') + '/en/' + path + '?code=012345')
    if (path === 'activate') await page.locator('#purchase-email').fill('alex@example.test')
    const input = page.locator(field)
    await expect(input).toHaveValue('012345')
    const replace = async (value: string) => {
      await input.focus()
      await input.selectText()
      // Dispatch a cancellable paste with local fixture data, without accessing the system clipboard.
      const prevented = await input.evaluate((element, text) => {
        const event = new Event('paste', { bubbles: true, cancelable: true })
        Object.defineProperty(event, 'clipboardData', { value: { getData: () => text } })
        return !element.dispatchEvent(event)
      }, value)
      expect(prevented).toBe(true)
    }
    await replace('1234567')
    await expect(page.locator('.code-form [role=alert]')).toBeVisible()
    await qa.capture('01-' + path + '-rejected-paste')
    await input.press('Enter')
    await expect(input).toHaveValue('')
    expect(requests).toEqual([])
    await replace('001-203')
    await expect(input).toHaveValue('001203')
    await expect(page.locator('.code-form [role=alert]')).toHaveCount(0)
    await input.press('Enter')
    await expect(page.locator('.code-form .success-message')).toBeVisible()
    expect(requests).toEqual(['001203'])
    await qa.capture('02-' + path + '-paste-ok')
  })
}

test('resume with a malformed watch code must stop before lookup @paid', async ({ page, qa }) => {
  qa.api('POST ' + purchase + '/continue', () => '0123456')
  await page.goto(await qa.site('store') + '/en/code?_ptxn=fixture-invalid')
  await expect(page.locator('.code-form [role=alert]')).toBeVisible()
  await qa.capture('01-resume')
  expect(qa.calls.some(req => req.url().endsWith(purchase))).toBe(false)
  await expect(page.locator('#watch-code')).toHaveValue('')
})

test('free user verifies the right email and watch after changing address @free', async ({ page, qa }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  const send = '/api/public/purchase/checkout/email/free/send'
  qa.api('POST ' + purchase, req => req.postDataJSON().emailCode
    ? { activated: true } : { emailVerificationRequired: true })
  qa.api('POST ' + send, () => ({ delivered: true }))
  await page.goto(await qa.site('store') + '/zh/code?code=012-345')
  const submit = page.locator('.code-form .primary')
  await expect(page.locator('#watch-code')).toHaveValue('012345')
  await submit.click()
  const email = page.locator('.code-form input[type=email]')
  const proof = page.locator('.code-form .coupon-input[inputmode=numeric]')
  await email.fill('first@example.test')
  await submit.click()
  await proof.fill('123456')
  await email.fill('alex@example.test')
  await expect(proof).toHaveCount(0)
  await submit.click()
  await expect(proof).toHaveValue('')
  await proof.fill('000321')
  await qa.capture('01-verify')
  await submit.click()
  await expect(page.locator('.code-form .success-message')).toBeVisible()
  expect(qa.calls.filter(req => req.url().endsWith(send)).map(req => req.postDataJSON()))
    .toEqual([{ email: 'first@example.test', watchCode: '012345' }, { email: 'alex@example.test', watchCode: '012345' }])
  expect(qa.calls.filter(req => req.url().endsWith(purchase)).map(req => req.postDataJSON()))
    .toEqual([{ code: '012345' }, { code: '012345', email: 'alex@example.test', emailCode: '000321' }])
  await qa.capture('02-free')
})

test('member unlocks via the current session without opening checkout @member', async ({ page, qa }) => {
  await page.setViewportSize({ width: 768, height: 1024 })
  const user = { id: 590, nickname: 'Sam', email: 'sam@example.test', premium: { active: true, lifetime: true }, roles: [] }
  await page.addInitScript(userInfo => {
    localStorage.setItem('wristo-user', JSON.stringify({ token: 'fixture-member', userInfo }))
  }, user)
  qa.api('GET /api/users/info', () => user)
  qa.api('POST /api/trials/check-purchase', () => ({
    isPurchase: true, activateStatus: 60, subscription: { name: 'Wristo Premium', planCode: 'lifetime', endTime: null },
  }))
  await page.goto(await qa.site('store') + '/en/code?code=0123456')
  const code = page.locator('#watch-code')
  await expect(code).toHaveValue('')
  await code.fill('001203')
  await page.locator('.code-form .primary').click()
  await expect(page.locator('.code-form .success-message')).toContainText('Wristo Premium')
  const check = qa.calls.find(req => req.url().endsWith('/api/trials/check-purchase'))!
  expect(check.headers().authorization).toBe('Bearer fixture-member')
  expect(check.postDataJSON()).toEqual({ code: '001203' })
  expect(qa.calls.some(req => req.url().endsWith(purchase))).toBe(false)
  await qa.capture('01-member')
})
