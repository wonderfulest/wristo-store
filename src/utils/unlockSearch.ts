/** Resolve Garmin unlock searches without treating ordinary product codes as unlock requests. */
export const getUnlockSearchQuery = (term: string): { code?: string } | null => {
  const q = term.normalize('NFKC').trim()
  if (/^\d{6}$/.test(q)) return { code: q }

  const isCodeQuery = /^(?:code|redeem[\s-]+code)(?:[\s:：-]+\d{6})?$/i.test(q)
  const isUnlockSearch = isCodeQuery || /\b(?:watch[\s-]*code|unlock(?:[\s-]*code)?|activation[\s-]*code|activate|activation)\b/i.test(q)
    || /解锁|解鎖|激活|啟用碼/.test(q)
  const isRedemptionQuery = /^(?:兑换码|兌換碼)(?:[\s:：-]+\d{6})?$/.test(q)
  if (!isUnlockSearch && !isRedemptionQuery) return null

  const code = q.match(/(?:^|[^\d])(\d{6})(?!\d)/)?.[1]
  return code ? { code } : {}
}
