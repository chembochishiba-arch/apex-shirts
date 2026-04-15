// Pricing utilities with ZMK currency (no VAT shown)

const PRICES = {
  round_neck: {
    retail: 75, // K75
    wholesale: 70, // K70
  },
  golf: {
    retail: 150, // K150
    wholesale: 145, // K145
  },
  kids: {
    retail: 65, // K65
    wholesale: 65,
  },
  cap: {
    retail: 30, // K30
    wholesale: 30,
  },
}

const WHOLESALE_TIERS = {
  1: { min: 25, discount: 0.1 }, // 10% off
  2: { min: 100, discount: 0.15 }, // 15% off
  3: { min: 500, discount: 0.2 }, // 20% off
}

export const formatPrice = (amount: number): string => {
  return new Intl.NumberFormat("en-ZM", {
    style: "currency",
    currency: "ZMK",
    minimumFractionDigits: 0,
  }).format(amount)
}

export const getProductPrice = (
  type: string,
  isRetail: boolean = true,
  customPrice?: number
): number => {
  if (customPrice) return customPrice
  
  const prices = PRICES[type as keyof typeof PRICES]
  return isRetail ? prices.retail : prices.wholesale
}

export const getWholesaleDiscount = (quantity: number): number => {
  if (quantity >= WHOLESALE_TIERS[3].min) return WHOLESALE_TIERS[3].discount
  if (quantity >= WHOLESALE_TIERS[2].min) return WHOLESALE_TIERS[2].discount
  if (quantity >= WHOLESALE_TIERS[1].min) return WHOLESALE_TIERS[1].discount
  return 0
}

export const calculateOrderTotal = (
  items: Array<{ price: number; quantity: number }>,
  discountPercent: number = 0
): { subtotal: number; discount: number; total: number } => {
  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0)
  const discount = subtotal * (discountPercent / 100)
  const total = subtotal - discount

  return { subtotal, discount, total }
}
