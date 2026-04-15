const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export function isValidUUID(value: unknown): value is string {
  return typeof value === "string" && UUID_REGEX.test(value)
}

export function isPositiveNumber(value: unknown): value is number {
  return typeof value === "number" && isFinite(value) && value > 0
}

export function isPositiveInteger(value: unknown): value is number {
  return isPositiveNumber(value) && Number.isInteger(value)
}

const VALID_ORDER_TYPES = ["pos", "retail"] as const
const VALID_PAYMENT_METHODS = ["cash", "mobile_money", "card", "bank_transfer"] as const
const VALID_ORDER_STATUSES = ["pending", "processing", "completed", "cancelled"] as const
const VALID_PAYMENT_STATUSES = ["pending", "paid", "failed", "refunded"] as const
const VALID_DELIVERY_TYPES = ["pickup", "delivery"] as const

export function isValidOrderType(v: unknown): boolean {
  return typeof v === "string" && (VALID_ORDER_TYPES as readonly string[]).includes(v)
}

export function isValidEnum(v: unknown, allowed: string[]): boolean {
  return typeof v === "string" && allowed.includes(v)
}

export function isValidPaymentMethod(v: unknown): boolean {
  return typeof v === "string" && (VALID_PAYMENT_METHODS as readonly string[]).includes(v)
}

export function isValidOrderStatus(v: unknown): boolean {
  return typeof v === "string" && (VALID_ORDER_STATUSES as readonly string[]).includes(v)
}

export function isValidPaymentStatus(v: unknown): boolean {
  return typeof v === "string" && (VALID_PAYMENT_STATUSES as readonly string[]).includes(v)
}

export function isValidDeliveryType(v: unknown): boolean {
  return typeof v === "string" && (VALID_DELIVERY_TYPES as readonly string[]).includes(v)
}

export function sanitizeString(value: unknown, maxLength = 500): string | undefined {
  if (typeof value !== "string") return undefined
  return value.trim().slice(0, maxLength)
}
