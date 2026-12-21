import instance from '@/config/axios'
import type { Bundle } from '@/types/product'

// 根据Bundle ID获取Bundle详情
export const getBundleById = (
  bundleId: number,
  params?: { device?: number }
): Promise<Bundle> => {
  return instance.get(`/public/bundles/${bundleId}`, {
    params: { populate: 'products', ...(params || {}) },
  })
}

type BundlePrice = Pick<Bundle, 'bundleId' | 'price' | 'paddlePriceId' | 'isActive'>

// Checkout always requests a new quote. Never merge empty product lists from a summary.
export async function fetchBundlePrice(bundleId: number): Promise<BundlePrice> {
  const data: Bundle = await instance.get(`/public/bundles/${bundleId}`, {
    headers: { 'Cache-Control': 'no-cache' },
  })
  const { price, paddlePriceId, isActive } = data
  return { bundleId: data.bundleId, price, paddlePriceId, isActive }
}

const prices = new Map<number, Promise<BundlePrice>>()

export function getBundlePrice(bundleId: number): Promise<BundlePrice> {
  const cached = prices.get(bundleId)
  if (cached) return cached
  const request = fetchBundlePrice(bundleId)
  prices.set(bundleId, request)
  const expire = () => prices.delete(bundleId)
  request.then(() => setTimeout(expire, 60000), expire)
  return request
}
