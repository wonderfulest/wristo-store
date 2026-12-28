import { test, expect } from './product.fixture'
import type { Page } from 'playwright/test'

const preview = [
  { appId: 701, name: 'Summit', amount: 201, purchased: false },
  { appId: 702, name: 'Counter', amount: 244, purchased: false },
]
const checkout = {
  transactionId: 'txn_preview', currencyCode: 'USD', subtotal: 445, discountRate: 10, discountAmount: 45,
  grandTotal: 400, estimatedTotal: 400, items: preview.map(item => ({ ...item, quantity: 1 })),
}

async function seed(page: Page, origin: string) {
  await page.addInitScript(({ origin, preview }) => {
    if (location.origin !== origin) return
    const items = preview.map((item, index) => ({
      appId: item.appId, name: item.name, price: 9.99, quantity: 1, addedAt: '2025-09-01T00:00:00Z',
      imageUrl: index ? '/images/utilities/quick-counter-venu3.png' : '/images/activation-venu3.png',
    }))
    localStorage.setItem('wristo-cart', JSON.stringify({ items }))
    Object.assign(window, {
      Paddle: {
        Initialized: true,
        Update() {},
        Checkout: {
          open({ transactionId }: { transactionId: string }) {
            document.documentElement.dataset.cartTransaction = transactionId
          },
          close() { delete document.documentElement.dataset.cartTransaction },
        },
      },
    })
  }, { origin, preview })
}

test('two items refresh in one check and charge the same rounded cents as the summary', async ({ page, qa }) => {
  const origin = await qa.signedIn('store', 'ROLE_USER')
  await seed(page, origin)
  const checks: unknown[] = []
  qa.api('POST /api/public/purchase/cart/check', req => {
    checks.push(req.postDataJSON())
    return { hasPurchasedItems: false, items: preview }
  })
  qa.api('POST /api/purchase/cart/checkout', () => checkout)
  qa.api('POST /api/public/purchase/checkout/admission', () => true)
  await page.goto(origin + '/en/user/cart')
  await expect(page.locator('.total-row strong')).toHaveText('$4.00')
  await expect(page.locator('.discount-row strong')).toHaveText('-$0.45')
  await expect(page.locator('.email-lock strong')).toHaveText('alex@example.test')
  expect(checks).toHaveLength(1)
  await page.locator('.item-image img').evaluateAll(images => Promise.all(images.map(image => (image as HTMLImageElement).decode())))
  await qa.capture('cart-summary')
  await page.locator('.checkout-btn').click()
  await expect(page.locator('html')).toHaveAttribute('data-cart-transaction', 'txn_preview')
  expect(checks).toHaveLength(2)
  expect(checks[1]).toMatchObject({email: 'alex@example.test', items: [{appId: 701, quantity: 1}, {appId: 702, quantity: 1}]})
})

test('a partial previous purchase stops checkout and removing it recalculates the discount', async ({page,qa}) => {
  await page.setViewportSize({width: 390, height: 844})
  const origin = await qa.signedIn('store', 'ROLE_USER')
  await seed(page, origin)
  qa.api('POST /api/public/purchase/cart/check', req => req.postDataJSON().email
    ? {hasPurchasedItems: true, items: [{...preview[0], purchased:true, purchaseType:'bundle', bundleName:'Alpine'}, preview[1]]}
    : {hasPurchasedItems:false,items:preview})
  await page.goto(origin + '/zh/user/cart')
  await expect(page.locator('.total-row strong')).toHaveText('$4.00')
  await page.locator('.checkout-btn').click()
  await expect(page.locator('.purchase-warning')).toContainText('Alpine')
  await expect(page.locator('.el-message')).toHaveCount(0)
  await expect(page.locator('.purchase-warning')).toBeInViewport()
  await expect(page.locator('.discount-row')).toContainText('多件优惠')
  await expect(page.locator('.discount-hint')).toContainText('15%')
  await qa.capture('cart-partial-purchase')
  await page.locator('.cart-item.purchased .remove-btn').click()
  await expect(page.locator('.cart-item')).toHaveCount(1)
  await expect(page.locator('.total-row strong')).toHaveText('$2.44')
  await expect(page.locator('.discount-row')).toHaveCount(0)
  expect(qa.calls.filter(req => req.url().endsWith('/cart/checkout'))).toHaveLength(0)
})

test('a changed price requires a new review before any payment', async ({page,qa}) => {
  const origin = await qa.signedIn('store', 'ROLE_USER')
  await seed(page, origin)
  qa.api('POST /api/public/purchase/cart/check', req => ({
    hasPurchasedItems:false,
    items:req.postDataJSON().email ? [{...preview[0],amount:301}, preview[1]] : preview,
  }))
  await page.goto(origin + '/en/user/cart')
  await expect(page.locator('.total-row strong')).toHaveText('$4.00')
  await page.locator('.checkout-btn').click()
  await expect(page.locator('.total-row strong')).toHaveText('$4.90')
  await expect(page.locator('.el-message')).toContainText('Review the updated prices')
  expect(qa.calls.filter(req => req.url().endsWith('/cart/checkout'))).toHaveLength(0)
})

test('a removed item invalidates a pending order before the SDK can open', async ({page,qa}) => {
  const origin = await qa.signedIn('store', 'ROLE_USER')
  await seed(page, origin)
  qa.api('POST /api/public/purchase/cart/check', () => ({hasPurchasedItems:false,items:preview}))
  let release!: () => void
  const gate = new Promise<void>(resolve => { release = resolve })
  qa.api('POST /api/purchase/cart/checkout', async () => { await gate; return checkout })
  await page.goto(origin + '/en/user/cart')
  await expect(page.locator('.total-row strong')).toHaveText('$4.00')
  const created = page.waitForRequest('**/api/purchase/cart/checkout')
  await page.locator('.checkout-btn').click()
  await created
  const finished = page.waitForResponse('**/api/purchase/cart/checkout')
  try {
    await page.locator('.cart-item .remove-btn').first().click()
  } finally {
    release()
  }
  await finished
  await expect(page.locator('.total-row strong')).toHaveText('$2.44')
  await expect(page.locator('.checkout-btn')).toBeEnabled()
  await expect(page.locator('html')).not.toHaveAttribute('data-cart-transaction', /.+/)
  expect(qa.calls.filter(req => req.url().endsWith('/checkout/admission'))).toHaveLength(0)
})
