import http from '@/config/axios'
import type { PageResult, Series } from '@/types'
import { homeRecommendations, type DailyFace as Face } from '@/api/visual'
type Section = { key: string; products: Face[] }
export type Row = Section & { title: string; category?: Series; error?: boolean }
const titles: Record<string, string> = {
  newest: 'home.catalogLatest',
  featured: 'home.featured',
  discover: 'home.discover',
  popular: 'home.catalogPopular',
  free: 'product.badge.free',
}

export async function loadHome(
  device: number,
  member: boolean,
  token: string,
  lang: string,
  signal: AbortSignal,
  onBanners: (faces: Face[]) => void,
) {
  const cohort = localStorage.getItem('home-v2-cohort') || crypto.randomUUID()
  localStorage.setItem('home-v2-cohort', cohort)
  const [daily, categories] = await Promise.all([
    homeRecommendations(device, cohort, token, signal).catch(() => null),
    http
      .get<unknown, Series[]>('/public/categories/all', {
        params: { lang, populate: 'image', recommend: device ? true : undefined },
        timeout: 5000,
        signal,
      })
      .catch(() => null),
  ])
  signal.throwIfAborted()
  const sections = daily?.enabled ? daily.sections ?? [] : []
  const managed = daily?.enabled && daily.managedRails
  const groups = new Map(sections.map((s) => [s.key, s.products]))
  const available = (categories ?? []).filter(
    (c) =>
      (c.isActive ?? 1) === 1 &&
      c.slug &&
      c.slug !== 'whole' &&
      (c.appCount ?? 0) >= (c.recommended ? 1 : 30),
  )
  const published = device
    ? []
    : sections.filter((s) => s.key.startsWith('category:')).map((s) => s.key.slice(9))
  const picks = available.filter((c) => c.recommended).map((c) => c.slug)
  const priority = published.length ? published : picks
  const count = Math.min(member ? 8 : 6, published.length || !picks.length ? 8 : Math.max(4, picks.length))
  const bySlug = new Map(available.map((c) => [c.slug, c]))
  const selected = [...new Set([...priority, ...bySlug.keys()])]
    .flatMap((slug) => bySlug.get(slug) ?? [])
    .slice(0, count)
  const keys = managed
    ? ['newest', 'featured', 'discover'].filter((key) => groups.has(key))
    : ['featured', 'discover'].filter((key) => groups.has(key)).concat('newest', 'popular', 'free')
  const rows: Row[] = keys.map((key) => ({ key, title: titles[key]!, products: [] }))
  for (const category of selected)
    rows.push({ key: 'category:' + category.slug, title: category.name, category, products: [] })

  async function products(row: Row) {
    if (groups.has(row.key)) return groups.get(row.key)!
    const free = row.key === 'free'
    const params = {
      slug: free ? undefined : (row.category?.slug ?? 'whole'),
      home: true,
      pageNum: 1,
      pageSize: row.key === 'popular' ? 50 : 20,
      orderBy: row.key === 'newest' ? 'lastGoLive:desc' : 'download:desc',
      device: device || undefined,
    }
    const page = await http.get<unknown, PageResult<Face>>(
      free ? '/public/products/free' : '/public/products/page/category',
      { params, signal, timeout: 6000 },
    )
    return page.list
  }
  const hasBanner = (p: Face) => /^https:\/\//i.test(p.bannerImageUrl ?? '')
  let banners = (groups.get('banner') ?? []).filter(hasBanner)
  if (!banners.length && managed)
    banners = sections
      .flatMap((s) => s.products)
      .filter(hasBanner)
      .slice(0, 5)
  if (banners.length) onBanners(banners)
  await Promise.all([
    ...rows.map(async (row) => {
      try {
        row.products = await products(row)
      } catch {
        row.error = true
      }
    }),
  ])
  if (!banners.length) banners = rows.flatMap(row => row.products).filter(hasBanner).slice(0, 5)
  const seen = new Set(banners.map((p) => p.appId))
  for (const row of rows) {
    const cards: Face[] = []
    for (const p of row.products) {
      if (!p.appId || seen.has(p.appId)) continue
      seen.add(p.appId)
      cards.push(p)
      if (cards.length === 10) break
    }
    row.products = cards
  }
  return {
    banners,
    rows: rows.filter((r) => r.products.length),
    error: !categories || rows.some((r) => r.error),
  }
}
