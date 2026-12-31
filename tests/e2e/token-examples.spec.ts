import { test, expect } from './product.fixture'

test('visitors can preview, filter and copy bilingual token combinations', async ({ page, qa }) => {
  const site = await qa.site('store')
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', { value: {
      writeText: async (text: string) => { document.body.dataset.copied = text },
    } })
  })
  await page.goto(site + '/en/tokens?tab=examples')
  const panel = page.locator('#tokens-examples-panel')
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
    expect(await panel.locator('article').count()).toBeGreaterThan(120)
    await expect(panel.getByText('大雪初候 · 鹖鴠不鸣', { exact: true })).toBeVisible()
    await qa.capture(language)
  }
  await panel.getByRole('searchbox').fill('ds9')
  const first = panel.locator('article').first()
  await expect(first.locator('code')).toHaveText('"心率 " + (ds9)')
  await first.getByRole('button').click()
  await expect(page.locator('body')).toHaveAttribute('data-copied', '"心率 " + (ds9)')
  await panel.getByRole('searchbox').clear()
  await panel.getByRole('combobox').selectOption({ label: '七十二候' })
  await expect(panel.locator('article')).toHaveCount(7)
  await panel.locator('article').first().scrollIntoViewIfNeeded()
  await qa.capture('seasonal')
  await page.goto(site + '/zh/tokens?tab=examples')
  await expect(panel.getByRole('heading', { name: '常用组合' })).toBeVisible()
  await expect(panel.locator('article button').first()).toHaveText('复制')
  await panel.locator('article').first().scrollIntoViewIfNeeded()
  await qa.capture('zh-site')
})
