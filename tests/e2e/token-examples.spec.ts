import { test, expect } from './product.fixture'

test('visitors can preview, filter and copy bilingual token combinations', async ({ page, qa }) => {
  const site = await qa.site('store')
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', { value: {
      writeText: async (text: string) => { document.body.dataset.copied = text },
    } })
  })
  await page.goto(site + '/en/tokens?tab=examples')
  const panel = page.locator('#tokens-quick-panel')
  await expect(panel.getByRole('heading', { name: 'Common combinations' })).toBeVisible()
  for (const language of ['en', 'zh']) {
    if (language === 'zh') {
      await page.setViewportSize({ width: 375, height: 812 })
      await panel.getByRole('button', { name: '中文' }).click()
    }
    const errors = await panel.evaluate(async element => {
      const modulePath = '/src/features/tokens/engine/expression/textTemplateTokens.ts'
      const { validateTokenTemplate } = await import(modulePath)
      return Array.from(element.querySelectorAll('article')).flatMap(card => {
        const expression = card.querySelector('code')!.textContent!
        const issues = validateTokenTemplate(expression)
        if (!card.querySelector('strong')!.textContent?.trim()) issues.push('blank')
        return issues.length ? [{ expression, issues }] : []
      })
    })
    expect(errors).toEqual([])
    expect(await panel.locator('article').count()).toBe(129)
    await expect(panel.getByText('大雪初候 · 鹖鴠不鸣', { exact: true })).toBeVisible()
    await qa.capture(language)
  }
  await panel.locator('.quick button').first().click()
  await expect(page.locator('body')).toHaveAttribute('data-copied', '(ds9) + " bpm"')
  await panel.getByRole('searchbox').fill('ds9')
  const first = panel.locator('article').first()
  await expect(first.locator('code')).toHaveText('"心率 " + (ds9)')
  await first.getByRole('button', { name: /^复制/ }).click()
  await expect(page.locator('body')).toHaveAttribute('data-copied', '"心率 " + (ds9)')
  await panel.getByRole('searchbox').clear()
  await panel.getByRole('button', { name: /^七十二候/ }).click()
  await expect(panel.locator('article')).toHaveCount(7)
  await panel.locator('article').first().scrollIntoViewIfNeeded()
  await qa.capture('seasonal')
  await page.goto(site + '/zh/tokens?tab=examples')
  await expect(panel.getByRole('heading', { name: '常用组合' })).toBeVisible()
  await expect(panel.locator('article button:last-child').first()).toHaveText('复制')
  await panel.locator('article').first().scrollIntoViewIfNeeded()
  await qa.capture('zh-site')
})

test('quick selection and custom editing fit phones and preserve edits', async ({ page, qa }) => {
  const site = await qa.site('store')
  await page.goto(site + '/zh/tokens')
  const tabs = page.locator('.tokens-page-tabs button')
  await expect(tabs).toHaveText(['快速选择', '自定义'])
  const fits = async () => {
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  }
  for (const width of [320, 390, 768, 1280]) {
    await page.setViewportSize({ width, height: 900 })
    await fits()
    await qa.capture('quick-' + width)
    await tabs.last().click()
    await expect(page.locator('#tokens-lookup-panel')).toBeVisible()
    await fits()
    await qa.capture('custom-' + width)
    await tabs.first().click()
  }
  await page.setViewportSize({ width: 360, height: 800 })
  const first = page.locator('.cards article').first()
  const expression = await first.locator('code').innerText()
  await first.getByText('自定义').click()
  const input = page.locator('#token-template-source')
  await expect(input).toHaveValue(expression)
  await page.locator('.token-card').first().getByText(/插入/).click()
  await expect(input).toHaveValue(expression + ' + " " + (dt1)')
  await tabs.first().click()
  await tabs.last().click()
  await expect(input).toHaveValue(expression + ' + " " + (dt1)')
  await page.getByRole('button', { name: '组合模板' }).click()
  await expect(page.locator('.cards article')).toHaveCount(129)
  await fits()
  await page.getByRole('button', { name: '说明教程' }).click()
  await fits()
  await page.locator('#tokens-guide-format-tab').click()
  await fits()
  await page.locator('.token-editor-card summary').click()
  await fits()
})
