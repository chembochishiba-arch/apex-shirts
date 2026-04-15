import { getSupabaseAdmin } from "./supabase"

const TWILIO_SID = process.env.TWILIO_ACCOUNT_SID
const TWILIO_AUTH = process.env.TWILIO_AUTH_TOKEN
const TWILIO_PHONE = process.env.TWILIO_PHONE_NUMBER
const TWILIO_WHATSAPP = process.env.TWILIO_WHATSAPP_NUMBER // e.g. "whatsapp:+14155238886"
const ADMIN_PHONE = process.env.ADMIN_NOTIFICATION_PHONE || "+260977000002"

async function sendSMS(to: string, body: string) {
  if (!TWILIO_SID || !TWILIO_AUTH || !TWILIO_PHONE) {
    console.log("[Notification] Twilio not configured. SMS:", { to, body })
    return false
  }

  const url = `https://api.twilio.com/2010-04-01/Accounts/${TWILIO_SID}/Messages.json`
  const params = new URLSearchParams({
    To: to,
    From: TWILIO_PHONE,
    Body: body,
  })

  const res = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: "Basic " + btoa(`${TWILIO_SID}:${TWILIO_AUTH}`),
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: params.toString(),
  })

  if (!res.ok) {
    console.error("[Notification] SMS failed:", await res.text())
    return false
  }
  return true
}

async function sendWhatsApp(to: string, body: string) {
  if (!TWILIO_SID || !TWILIO_AUTH || !TWILIO_WHATSAPP) {
    console.log("[Notification] WhatsApp not configured:", { to, body })
    return false
  }

  const url = `https://api.twilio.com/2010-04-01/Accounts/${TWILIO_SID}/Messages.json`
  const params = new URLSearchParams({
    To: `whatsapp:${to}`,
    From: TWILIO_WHATSAPP,
    Body: body,
  })

  const res = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: "Basic " + btoa(`${TWILIO_SID}:${TWILIO_AUTH}`),
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: params.toString(),
  })

  if (!res.ok) {
    console.error("[Notification] WhatsApp failed:", await res.text())
    return false
  }
  return true
}

export async function notifyOrderPlaced(orderNumber: string, customerPhone: string, total: number) {
  const msg = `Apex Shirts: Your order ${orderNumber} has been placed! Total: K${total.toFixed(2)}. We'll notify you when it's ready.`
  
  // Notify customer
  await sendWhatsApp(customerPhone, msg).catch(() => sendSMS(customerPhone, msg))
  
  // Notify admin
  const adminMsg = `New order ${orderNumber} — K${total.toFixed(2)} from ${customerPhone}`
  await sendSMS(ADMIN_PHONE, adminMsg)
}

export async function notifyOrderStatusChange(orderNumber: string, customerPhone: string, status: string) {
  const statusMessages: Record<string, string> = {
    packed: `Apex Shirts: Your order ${orderNumber} has been packed and is ready!`,
    delivered: `Apex Shirts: Your order ${orderNumber} has been delivered. Thank you for shopping with us!`,
    cancelled: `Apex Shirts: Your order ${orderNumber} has been cancelled. Contact us for any questions.`,
  }

  const msg = statusMessages[status]
  if (msg) {
    await sendWhatsApp(customerPhone, msg).catch(() => sendSMS(customerPhone, msg))
  }
}

export async function notifyLowStock(productName: string, currentQty: number) {
  const msg = `⚠️ Low Stock Alert: ${productName} is down to ${currentQty} units. Reorder soon!`
  await sendSMS(ADMIN_PHONE, msg)
}

export async function checkAndNotifyLowStock() {
  const supabase = getSupabaseAdmin()
  const { data } = await supabase
    .from("inventory_batches")
    .select("product_id, quantity, products(name)")
    .lt("quantity", 10)

  if (data) {
    for (const item of data) {
      const productName = (item as any).products?.name || "Unknown"
      await notifyLowStock(productName, item.quantity)
    }
  }
}
