import { test, expect } from './product.fixture'

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, locale: 'de-DE' })

test('new customer can create an account after checkout and return to Store @new', async ({ page, qa }) => {
  const store = await qa.site('store')
  const sso = await qa.site('sso')
  await page.addInitScript(origin => {
    if (location.origin === origin) {
      localStorage.setItem('shopOptions', JSON.stringify({
        order: { referenceId: 'TEST-304', productName: 'Orbit', amount: 3.99 },
      }))
    }
  }, store)
  qa.api('GET /api/sso/session', () => ({ authenticated: false }))
  qa.api('POST /api/auth/email/send-code', () => true)
  qa.api('POST /api/auth/email/verify-code', () => ({ token: 'fixture-signup', userInfo: { id: 304 } }))
  qa.api('POST /api/sso/login', () => 'local-exchange')
  qa.api('POST /api/public/sso/token', () => ({ accessToken: 'fixture-store', expiresIn: 3600 }))
  qa.api('GET /api/users/info', () => ({ id: 304, nickname: 'Alex', email: 'alex@example.test', roles: [] }))
  const home = '/api/v2/home/recommendations'
  qa.api('GET ' + home, () => ({ enabled: false, sections: [] }))
  await page.goto(store + '/de/payment/success')
  const create = page.locator('.account-actions button').first()
  await expect(create).toBeVisible()
  await qa.capture('01-store')
  await create.click()
  await expect(page.locator('#auth-title')).toBeVisible()
  await qa.capture('02-register')
  const url = new URL(page.url())
  expect(url.origin).toBe(sso)
  expect(url.searchParams.get('redirect_uri')).toBe(store + '/auth/callback')
  expect(url.searchParams.get('client')).toBe('store')
  await expect(page.locator('html')).toHaveAttribute('lang', 'de')
  await expect(page.locator('#code')).toBeVisible()
  await page.locator('#email').fill('alex@example.test')
  await page.locator('.inside button').click()
  await expect(page.locator('.inside button')).toBeDisabled()
  await page.locator('#code').fill('012345')
  await page.locator('.submit').click()
  await page.waitForURL(url => url.origin === store && url.pathname !== '/auth/callback')
  const verify = qa.calls.find(req => req.url().endsWith('/api/auth/email/verify-code'))!
  expect(verify.postDataJSON()).toEqual({ email: 'alex@example.test', code: '012345' })
  expect(verify.headers()['x-registration-source']).toBe('store')
  expect(qa.calls.find(req => req.url().endsWith('/api/public/sso/token'))?.postDataJSON()).toEqual({
    clientId: 'store', code: 'local-exchange', redirectUri: store + '/auth/callback',
  })
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('wristo-user') || '{}').userInfo?.id)).toBe(304)
  await expect(page.locator('.catalog-home')).toBeVisible()
  await expect.poll(() => qa.calls.find(req => new URL(req.url()).pathname === home)?.headers().authorization)
    .toBe('Bearer fixture-store')
  await qa.capture('03-return')
})

test('a signup code is cleared when the email changes without bypassing the resend timer @new', async ({ page, qa }) => {
  const sso = await qa.site('sso')
  const send = '/api/auth/email/send-code'
  qa.api('GET /api/sso/session', () => ({ authenticated: false }))
  qa.api('POST ' + send, () => true)
  await page.goto(sso + '/en/register')
  const email = page.locator('#email')
  const code = page.locator('#code')
  const resend = page.locator('.inside button')
  await email.fill('first@example.test')
  await resend.click()
  await expect(page.getByRole('status')).toContainText('a code has been sent')
  await code.fill('012345')
  await expect(page.locator('.submit')).toBeEnabled()
  await email.fill('FIRST@example.test')
  await expect(code).toHaveValue('012345')
  await email.fill('second@example.test')
  await qa.capture('01-email-changed')
  await expect(page.getByRole('status')).toHaveCount(0)
  await expect(code).toHaveValue('')
  await expect(page.locator('.submit')).toBeDisabled()
  await expect(resend).toBeDisabled()
  expect(qa.calls.filter(r => r.url().endsWith(send)).map(r => r.postDataJSON()))
    .toEqual([{ email: 'first@example.test' }])
})

test('keyboard language changes keep the registration form and return context @new @locale', async ({ page, qa }) => {
  await page.setViewportSize({ width: 320, height: 568 })
  await page.goto(await qa.site('sso') + '/fr/register?client=store&next=%2Fcheckout')
  await page.locator('#email').fill('alex@example.test')
  const current = page.locator('.lang-switcher .current')
  await current.focus()
  await current.press('Enter')
  await expect(current).toHaveAttribute('aria-expanded', 'true')
  const german = page.getByRole('button', { name: 'Deutsch', exact: true })
  await german.focus()
  await qa.capture('01-switch-open')
  await german.press('Escape')
  await expect(current).toHaveAttribute('aria-expanded', 'false')
  await expect(current).toBeFocused()
  await current.press('Enter')
  expect((await german.boundingBox())?.height).toBeGreaterThanOrEqual(44)
  await german.press('Enter')
  await expect(page.locator('html')).toHaveAttribute('lang', 'de')
  await expect(page.locator('#email')).toHaveValue('alex@example.test')
  await expect(page.locator('#code')).toBeVisible()
  await expect(page.locator('#auth-title')).toHaveText('Wristo-Konto erstellen')
  await qa.capture('02-switch-registered')
  expect(new URL(page.url()).searchParams.get('next')).toBe('/checkout')
  expect(new URL(page.url()).searchParams.get('mode')).toBe('signup')
})

test('registration footer points to both localized public information pages @new @locale', async ({ page, qa }) => {
  await page.goto(await qa.site('sso') + '/de/register?client=store')
  await expect(page.locator('#code')).toBeEditable()
  const nav = page.locator('.footer-nav')
  await nav.scrollIntoViewIfNeeded()
  await qa.capture('01-registration-footer')
  const links = await nav.locator('a').evaluateAll(nodes => nodes.map(a => a.getAttribute('href') || ''))
  expect(links).toEqual(['https://www.wristo.io/de/terms-and-conditions', 'https://www.wristo.io/de/privacy-policy'])
  const store = await qa.site('store')
  for (const [index, link] of links.entries()) {
    // Exercise the matching route on the local build without leaving loopback.
    await page.goto(store + new URL(link).pathname)
    await expect(page.locator(index === 0 ? '.terms-title' : '.privacy-title')).toBeVisible()
    await qa.capture(index === 0 ? '02-terms' : '03-privacy')
  }
})

test('corrected email and code enable the actions without another blur @new', async ({ page, qa }) => {
  await page.goto(await qa.site('sso') + '/fr/auth')
  await page.locator('.tabs button').last().click()
  const email = page.locator('#email')
  await email.fill('incomplete')
  await email.blur()
  await expect(page.getByRole('alert')).toBeVisible()
  await email.fill('alex@example.test')
  await qa.capture('01-email-corrected')
  await expect(page.locator('.inside button')).toBeEnabled()
  const code = page.locator('#code')
  await code.fill('123')
  await code.blur()
  await expect(page.getByRole('alert')).toBeVisible()
  await code.fill('012345')
  await expect(page.getByRole('alert')).toHaveCount(0)
  await expect(page.locator('.submit')).toBeEnabled()
  await qa.capture('02-code-corrected')
})

for (const [lang, codeLabel, submitLabel, signupTitle, signupAction] of [
  ['en', 'Email code', 'Sign in', 'Create your Wristo account', 'Continue'],
  ['zh', '邮箱验证码', '登录', '注册 Wristo 账号', '继续'],
  ['de', 'E-Mail-Code', 'Anmelden', 'Wristo-Konto erstellen', 'Weiter'],
  ['fr', 'Code par e-mail', 'Se connecter', 'Créer un compte Wristo', 'Continuer'],
  ['es', 'Código por correo', 'Iniciar sesión', 'Crear una cuenta de Wristo', 'Continuar'],
  ['it', 'Codice via email', 'Accedi', 'Crea un account Wristo', 'Continua'],
]) {
  test(`${lang} sign-in controls fit a small phone and follow the locale @locale`, async ({ page, qa }) => {
    await page.setViewportSize({ width: 320, height: 568 })
    await page.goto(await qa.site('sso') + '/' + lang + '/login?client=merchant')
    const tab = page.locator('.tabs button').last()
    await tab.click()
    await qa.capture('01-language-' + lang)
    await expect(page.locator('html')).toHaveAttribute('lang', lang)
    expect(await tab.innerText()).toBe(codeLabel)
    expect(await page.locator('.submit').innerText()).toBe(submitLabel)
    const brand = await page.locator('.brand span').boundingBox()
    const language = await page.locator('.lang-switcher .current').boundingBox()
    if (brand && language) expect(brand.x + brand.width).toBeLessThanOrEqual(language.x)
    expect(await tab.evaluate(el => el.scrollHeight - el.clientHeight)).toBeLessThanOrEqual(1)
  })

  test(`${lang} registration explains email sign-up and lets existing users switch to passwords @new @locale`, async ({ page, qa }) => {
    await page.setViewportSize({ width: 320, height: 568 })
    await page.goto(await qa.site('sso') + '/' + lang + '/register?client=store')
    await expect(page.locator('#code')).toBeVisible()
    await qa.capture('01-register-' + lang)
    await expect(page.locator('#auth-title')).toHaveText(signupTitle)
    await expect(page.locator('.submit')).toHaveText(signupAction)
    await expect(page.locator('.submit')).toBeInViewport({ ratio: 1 })
    for (const button of await page.locator('.tabs button').all()) {
      expect(await button.evaluate(el => el.getBoundingClientRect().height)).toBeGreaterThanOrEqual(44)
    }
    await page.locator('.tabs button').first().click()
    await expect(page.locator('#password')).toBeVisible()
    await expect(page.locator('#auth-title')).not.toHaveText(signupTitle)
    await expect(page.locator('.submit')).toHaveText(submitLabel)
    await page.locator('.tabs button').last().click()
    await expect(page.locator('#auth-title')).toHaveText(signupTitle)
  })
}
