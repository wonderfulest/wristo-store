// The USD catalog also serves iOS. Only the web single-face purchase uses the Paddle floor.
export function webFacePrice(price: number | string | null | undefined): number {
  const amount = Number(price ?? 0)
  return amount > 0 ? Math.max(1.99, amount) : amount
}
