import { test, expect, apiPath, BusinessError } from './product.fixture'
import type { Page } from 'playwright/test'

const oldEmail = 'source@example.test'
const newEmail = 'recipient@example.test'
const change = '/api/admin/users/change/email'
const merge = '/api/admin/users/merge/email-entitlements'
const view = '/users/user-management/change-email?userId=11&oldEmail=wrong@example.test'
const recipient = { id: 22, email: 'Recipient@example.test' }
const conflict = () => Object.assign(new BusinessError(409, '邮箱已注册'), { data: recipient })
const original = (page: Page) => page.getByPlaceholder('选择用户后自动带出')
const address = (page: Page) => page.getByPlaceholder('请输入新邮箱')
const submit = (page: Page) => page.getByRole('button', { name: '提交变更' })
const dialog = (page: Page, title: string) => page.locator('.el-message-box').filter({ hasText: title })

test.beforeEach(async ({ qa }) => {
  qa.api('GET /api/admin/users/get/11', () => ({ id: 11, email: oldEmail }))
  qa.api('POST ' + change, conflict)
  qa.api('POST ' + merge, () => recipient)
})

async function requestChange(page: Page, dashboard: string) {
  await page.goto(dashboard + view)
  await expect(original(page)).toHaveValue(oldEmail)
  await address(page).fill(newEmail)
  await submit(page).click()
  const box = dialog(page, '确认变更邮箱')
  await expect(box).toContainText('#11')
  await expect(box).toContainText(oldEmail)
  await expect(box).toContainText(newEmail)
  await expect(address(page)).toBeDisabled()
  await box.getByRole('button', { name: '确认', exact: true }).click()
}

test('admin confirms the exact two accounts and submits the canonical registered address once @admin', async ({ page, qa }) => {
  await requestChange(page, await qa.signedIn('dashboard', 'ROLE_ADMIN'))
  const box = dialog(page, '确认合并邮箱权益')
  for (const field of ['#11', oldEmail, '#22', recipient.email]) await expect(box).toContainText(field)
  await expect(page.locator('.el-overlay-message-box').filter({ has: box })).toHaveCSS('opacity', '1')
  await expect(box.getByRole('button', { name: '确认合并' })).toBeVisible()
  expect(qa.calls.some(req => apiPath(req) === merge)).toBe(false)
  await qa.capture('confirm-email-merge')
  await box.getByRole('button', { name: '确认合并' }).click()
  await expect(page.getByText('邮箱权益合并成功')).toBeVisible()
  await expect(address(page)).toHaveValue('')
  await expect(original(page)).toHaveValue(oldEmail)
  expect(qa.calls.filter(req => apiPath(req) === change).map(req => req.postDataJSON()))
    .toEqual([{ userId: 11, oldEmail, newEmail }])
  expect(qa.calls.filter(req => apiPath(req) === merge).map(req => req.postDataJSON()))
    .toEqual([{ userId: 11, targetUserId: 22, oldEmail, newEmail: recipient.email }])
})

test('admin cancellation never transfers entitlements @admin', async ({ page, qa }) => {
  await requestChange(page, await qa.signedIn('dashboard', 'ROLE_ADMIN'))
  await dialog(page, '确认合并邮箱权益').getByRole('button', { name: '取消' }).click()
  await expect(address(page)).toBeEnabled()
  await expect(address(page)).toHaveValue(newEmail)
  expect(qa.calls.some(req => apiPath(req) === merge)).toBe(false)
})

test('an old API message without a verified recipient cannot trigger a merge @admin', async ({ page, qa }) => {
  qa.api('POST ' + change, () => new BusinessError(400, 'new Email already exists'))
  await requestChange(page, await qa.signedIn('dashboard', 'ROLE_ADMIN'))
  await expect(page.getByText('new Email already exists')).toBeVisible()
  await expect(address(page)).toBeEnabled()
  await expect(dialog(page, '确认合并邮箱权益')).toHaveCount(0)
  expect(qa.calls.some(req => apiPath(req) === merge)).toBe(false)
})

test('admin changes an unused email without opening the transfer dialog @admin', async ({ page, qa }) => {
  qa.api('POST ' + change, () => ({ id: 11, email: newEmail }))
  await requestChange(page, await qa.signedIn('dashboard', 'ROLE_ADMIN'))
  await expect(original(page)).toHaveValue(newEmail)
  await expect(address(page)).toHaveValue('')
  expect(qa.calls.some(req => apiPath(req) === merge)).toBe(false)
})

test('switching account before confirmation invalidates the pending transfer @admin', async ({ page, qa }) => {
  qa.api('GET /api/admin/users/get/33', () => ({ id: 33, email: 'another@example.test' }))
  await requestChange(page, await qa.signedIn('dashboard', 'ROLE_ADMIN'))
  const box = dialog(page, '确认合并邮箱权益')
  await expect(box).toBeVisible()
  await page.evaluate(() => {
    history.pushState(history.state, '', '?userId=33')
    window.dispatchEvent(new PopStateEvent('popstate', { state: history.state }))
  })
  await expect(original(page)).toHaveValue('another@example.test')
  await box.getByRole('button', { name: '确认合并' }).click()
  await expect(address(page)).toBeEnabled()
  await expect(address(page)).toHaveValue('')
  expect(qa.calls.some(req => apiPath(req) === merge)).toBe(false)
})

test('a changed recipient fails visibly without silently reassigning the transfer @admin', async ({ page, qa }) => {
  qa.api('POST ' + merge, () => new BusinessError(409, '接收账号已变更，请重新确认'))
  await requestChange(page, await qa.signedIn('dashboard', 'ROLE_ADMIN'))
  await dialog(page, '确认合并邮箱权益').getByRole('button', { name: '确认合并' }).click()
  await expect(page.getByText('接收账号已变更，请重新确认')).toHaveCount(1)
  await expect(address(page)).toBeEnabled()
  await expect(address(page)).toHaveValue(newEmail)
  expect(qa.calls.filter(req => apiPath(req) === merge)).toHaveLength(1)
})
