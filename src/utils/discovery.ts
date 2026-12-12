export const prices = ['any', 'free', 'paid', 'under3', 'from3'] as const
export type Price = typeof prices[number]

export function matchesPrice(price: number | null | undefined, filter: Price) {
  if (filter === 'any') return true
  if (price == null || !Number.isFinite(price) || price < 0) return false
  if (filter === 'free') return price === 0
  if (filter === 'paid') return price > 0
  return filter === 'under3' ? price < 3 : price >= 3
}

type Item = { appId: number }

export function pickSeeds<T extends Item>(saved: T[], recent: T[]) {
  const unique = new Map<number, T>()
  for (const face of [saved[0], recent[0], ...saved, ...recent]) {
    if (face && !unique.has(face.appId)) unique.set(face.appId, face)
    if (unique.size === 3) break
  }
  return [...unique.values()]
}

// Blend sources by rank so one favorite cannot fill the entire first row.
export function blend<T extends Item>(lists: T[][], excluded: Set<number>) {
  const seen = new Set(excluded)
  const result: T[] = []
  for (let i = 0; i < Math.max(0, ...lists.map(list => list.length)); i++) {
    for (const list of lists) {
      const face = list[i]
      if (!face?.appId || seen.has(face.appId)) continue
      seen.add(face.appId)
      result.push(face)
    }
  }
  return result
}
