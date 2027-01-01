import type { ProductBaseVO } from '@/types'
import { BizErrorCode } from '@/constant/errorCode'

export type VisualMatch = {
  product: ProductBaseVO
  similarity: number
  ambientMatch?: boolean
  display: string
  style: string
  palette: string[]
}
export type DailyFace = ProductBaseVO & { bannerImageUrl?: string; visualPreference?: 'neutral' | 'like' }
export type DailyResponse = { enabled: boolean; managedRails?: boolean; sections?: { key: string; products: DailyFace[] }[] }

// These optional recommendations fail quietly. An expired session should leave the public catalog usable.
async function query<T>(path: string, params: Record<string, string | number>, signal: AbortSignal,
                        options: { image?: Blob; token?: string; timeout?: number } = {}) {
  const controller = new AbortController()
  if (signal.aborted) throw new DOMException('Canceled', 'AbortError')
  const cancel = () => controller.abort()
  signal.addEventListener('abort', cancel, { once: true })
  const timeout = window.setTimeout(cancel, options.timeout ?? 4000)
  try {
    const url = new URL('/api/' + path, window.location.origin)
    for (const [key, value] of Object.entries(params)) url.searchParams.set(key, String(value))
    const res = await fetch(url, {
      method: options.image ? 'POST' : 'GET',
      body: options.image,
      headers: options.token ? { Authorization: 'Bearer ' + options.token } : {},
      signal: controller.signal, credentials: 'omit', mode: 'same-origin', redirect: 'error', cache: 'no-store'
    })
    if (!res.ok) throw new Error('Request failed')
    const envelope: { code: number; data?: T } = await res.json()
    if (envelope.code !== BizErrorCode.SUCCESS || !envelope.data) throw new Error('Unavailable')
    return envelope.data
  } finally {
    clearTimeout(timeout)
    signal.removeEventListener('abort', cancel)
  }
}

const base = 'public/products/visual/'
export const visualStatus = (signal: AbortSignal) => query<{ upload: boolean }>(base + 'status', {}, signal)
export const similarFaces = (appId: number, device: number, signal: AbortSignal) =>
  query<VisualMatch[]>(base + 'similar/' + appId, { device, limit: 6 }, signal)
export const findByImage = (image: Blob, device: number, display: string, style: string, signal: AbortSignal) =>
  query<VisualMatch[]>(base + 'search', { device, display, style, limit: 12 }, signal, { image, timeout: 15000 })

export async function homeRecommendations(device: number, cohort: string, token: string, signal: AbortSignal) {
  const params = { platform: 'web', build: 'web', device, cohort }
  const path = 'v2/home/recommendations'
  if (token) {
    try {
      return await query<DailyResponse>(path, params, signal, { token })
    } catch (error) {
      if (signal.aborted) throw error
    }
  }
  return query<DailyResponse>('public/' + path, params, signal)
}
