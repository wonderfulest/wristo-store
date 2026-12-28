// The checkout API returns USD cents. Round only after applying the percentage to the subtotal.
export const cartPricing = (items: readonly { price: number }[]) => {
  const amounts = items.map(item => Math.round(item.price * 100))
  const subtotal = amounts.reduce((sum, amount) => sum + amount, 0)
  const eligibleCount = amounts.filter(amount => amount > 0).length
  const rate = eligibleCount >= 5 ? 20 : eligibleCount >= 3 ? 15 : eligibleCount >= 2 ? 10 : 0
  const discount = Math.round((subtotal * rate) / 100)
  return { amounts, subtotal, eligibleCount, rate, discount, total: subtotal - discount }
}
