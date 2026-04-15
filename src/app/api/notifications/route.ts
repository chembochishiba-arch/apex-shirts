import { NextRequest, NextResponse } from "next/server"
import { notifyOrderPlaced, notifyOrderStatusChange, checkAndNotifyLowStock } from "@/lib/notifications"
import { isValidEnum } from "@/lib/validation"

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { type } = body

    if (!isValidEnum(type, ["order_placed", "status_change", "low_stock_check"])) {
      return NextResponse.json({ error: "Invalid notification type" }, { status: 400 })
    }

    switch (type) {
      case "order_placed": {
        const { order_number, customer_phone, total } = body
        if (!order_number || !customer_phone || !total) {
          return NextResponse.json({ error: "Missing order_number, customer_phone, or total" }, { status: 400 })
        }
        await notifyOrderPlaced(order_number, customer_phone, total)
        break
      }
      case "status_change": {
        const { order_number, customer_phone, status } = body
        if (!order_number || !customer_phone || !status) {
          return NextResponse.json({ error: "Missing order_number, customer_phone, or status" }, { status: 400 })
        }
        await notifyOrderStatusChange(order_number, customer_phone, status)
        break
      }
      case "low_stock_check": {
        await checkAndNotifyLowStock()
        break
      }
    }

    return NextResponse.json({ success: true })
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Notification failed" }, { status: 500 })
  }
}
