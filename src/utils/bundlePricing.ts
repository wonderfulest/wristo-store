const normalizePercentageValue = (value?: number) => {
  const n = Number(value)
  if (!Number.isFinite(n)) return null
  if (n <= 0) return null
  if (n > 100) return null
  return n
}

const normalizeFlatAmount = (value?: number) => {
  const n = Number(value)
  if (!Number.isFinite(n)) return null
  if (n <= 0) return null

  // Paddle flat discounts are denominated in minor units (USD cents).
  return n / 100
}

export const computeDiscountedPrice = (basePrice: number, discount?: { type?: string; value?: number }) => {
  const base = Number.isFinite(Number(basePrice)) ? Number(basePrice) : 0
  const type = String(discount?.type || '').toLowerCase()

  if (!discount || !type) return { finalPrice: base, applied: false }

  if (type === 'percentage') {
    const pct = normalizePercentageValue(discount.value)
    if (!pct) return { finalPrice: base, applied: false }
    const final = Math.max(0, base * (1 - pct / 100))
    return { finalPrice: Number(final.toFixed(2)), applied: final < base }
  }

  if (type === 'flat' || type === 'flat_per_seat') {
    const flat = normalizeFlatAmount(discount.value)
    if (!flat) return { finalPrice: base, applied: false }
    const final = Math.max(0, base - flat)
    return { finalPrice: Number(final.toFixed(2)), applied: final < base }
  }

  return { finalPrice: base, applied: false }
}


export async function loadFreshBundleQuote<T extends { bundleId: number; price: number; paddlePriceId?: string; isActive?: number }>(
  bundleId: number,
  discountCode: string,
  fetchBundle: (id: number) => Promise<T>,
  validateDiscount: (request: { priceId: string; discountCode: string }) => Promise<{ valid: boolean; discount?: { type?: string; value?: number } }>,
) {
  const bundle = await fetchBundle(bundleId)
  if (bundle.bundleId !== bundleId || bundle.isActive !== 1 || !bundle.paddlePriceId
      || !Number.isFinite(Number(bundle.price)) || Number(bundle.price) <= 0) {
    throw new Error('Bundle is unavailable')
  }
  const base = Number(bundle.price)
  const result = discountCode ? await validateDiscount({ priceId: bundle.paddlePriceId, discountCode }) : null
  const calculated = computeDiscountedPrice(base, result?.discount)
  return { bundle, discount: {
    valid: !!result?.valid && calculated.applied,
    originalPrice: base, finalPrice: result?.valid ? calculated.finalPrice : base,
    currency: 'USD', discount: result?.discount, discountCode,
  } }
}
