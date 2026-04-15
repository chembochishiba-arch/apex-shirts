import { NextRequest, NextResponse } from "next/server"
import { getSupabaseAdmin } from "@/lib/supabase"
import { notifyOrderPlaced } from "@/lib/notifications"

const supabase = getSupabaseAdmin()
import {
  isValidUUID, isPositiveNumber, isPositiveInteger,
  isValidOrderType, isValidPaymentMethod, isValidOrderStatus,
  isValidPaymentStatus, isValidDeliveryType,
} from "@/lib/validation"

const DEFAULT_OUTLET_ID = '11111111-1111-1111-1111-111111111111'
const DEFAULT_USER_ID = '22222222-2222-2222-2222-222222222222'
const WALK_IN_CUSTOMER_ID = '33333333-3333-3333-3333-333333333333'

// Generate next APX order number
async function generateOrderNumber(): Promise<string> {
  const { data } = await supabase
    .from('orders')
    .select('order_number')
    .like('order_number', 'APX-%')
    .order('order_number', { ascending: false })
    .limit(1)

  let nextNum = 1
  if (data && data.length > 0) {
    const match = data[0].order_number.match(/APX-\d+-(\d+)/)
    if (match) nextNum = parseInt(match[1]) + 1
  }

  const year = new Date().getFullYear()
  return `APX-${year}-${String(nextNum).padStart(4, '0')}`
}

// Create new order (complete POS flow: order + items + payment + inventory deduction)
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const {
      customer_id,
      outlet_id,
      created_by_id,
      order_type = 'pos',
      items, // [{ product_id, quantity, unit_price }]
      payment_method = 'cash',
      delivery_type = 'pickup',
      delivery_address,
      notes,
    } = body

    if (!items || !Array.isArray(items) || items.length === 0) {
      return NextResponse.json({ error: "Items are required" }, { status: 400 })
    }

    if (items.length > 100) {
      return NextResponse.json({ error: "Too many items (max 100)" }, { status: 400 })
    }

    if (!isValidOrderType(order_type)) {
      return NextResponse.json({ error: "Invalid order type" }, { status: 400 })
    }

    if (!isValidPaymentMethod(payment_method)) {
      return NextResponse.json({ error: "Invalid payment method" }, { status: 400 })
    }

    if (delivery_type && !isValidDeliveryType(delivery_type)) {
      return NextResponse.json({ error: "Invalid delivery type" }, { status: 400 })
    }

    if (customer_id && !isValidUUID(customer_id)) {
      return NextResponse.json({ error: "Invalid customer_id" }, { status: 400 })
    }

    if (outlet_id && !isValidUUID(outlet_id)) {
      return NextResponse.json({ error: "Invalid outlet_id" }, { status: 400 })
    }

    for (const item of items) {
      if (!isValidUUID(item.product_id)) {
        return NextResponse.json({ error: "Invalid product_id in items" }, { status: 400 })
      }
      if (!isPositiveInteger(item.quantity)) {
        return NextResponse.json({ error: "Item quantity must be a positive integer" }, { status: 400 })
      }
      if (!isPositiveNumber(item.unit_price)) {
        return NextResponse.json({ error: "Item unit_price must be a positive number" }, { status: 400 })
      }
    }

    // Calculate totals
    const subtotal = items.reduce(
      (sum: number, item: any) => sum + item.unit_price * item.quantity, 0
    )

    const orderNumber = await generateOrderNumber()

    // 1. Create order
    const { data: order, error: orderError } = await supabase
      .from("orders")
      .insert({
        order_number: orderNumber,
        customer_id: customer_id || WALK_IN_CUSTOMER_ID,
        outlet_id: outlet_id || DEFAULT_OUTLET_ID,
        created_by_id: created_by_id || DEFAULT_USER_ID,
        order_type,
        total_amount: subtotal,
        tax_amount: 0,
        status: "completed",
        payment_status: "paid",
        payment_method,
        delivery_type,
        delivery_address,
        notes,
      })
      .select()
      .single()

    if (orderError) throw orderError

    // 2. Add order items
    const itemInserts = items.map((item: any) => ({
      order_id: order.id,
      product_id: item.product_id,
      quantity: item.quantity,
      unit_price: item.unit_price,
      subtotal: item.unit_price * item.quantity,
      ...(item.size ? { size: item.size } : {}),
    }))

    const { error: itemsError } = await supabase
      .from("order_items")
      .insert(itemInserts)

    if (itemsError) throw itemsError

    // 3. Create payment record
    const { error: paymentError } = await supabase
      .from("payments")
      .insert({
        order_id: order.id,
        amount: subtotal,
        currency: "ZMW",
        payment_method,
        status: "completed",
        reference: `POS-${orderNumber}`,
      })

    if (paymentError) console.error("Payment record error:", paymentError)

    // 4. Deduct inventory (FIFO - oldest batches first)
    for (const item of items) {
      let remaining = item.quantity

      // Get batches for this product at this outlet, oldest first
      const { data: batches } = await supabase
        .from("inventory_batches")
        .select("id, quantity, batch_code")
        .eq("product_id", item.product_id)
        .eq("outlet_id", outlet_id || DEFAULT_OUTLET_ID)
        .gt("quantity", 0)
        .order("received_date", { ascending: true })

      if (batches) {
        for (const batch of batches) {
          if (remaining <= 0) break

          const deduct = Math.min(remaining, batch.quantity)

          // Update batch quantity
          await supabase
            .from("inventory_batches")
            .update({ quantity: batch.quantity - deduct })
            .eq("id", batch.id)

          // Record inventory movement
          await supabase
            .from("inventory_movements")
            .insert({
              batch_id: batch.id,
              type: "out",
              quantity: deduct,
              reference: order.id,
            })

          remaining -= deduct
        }
      }
    }

    // 5. Send notification (fire-and-forget)
    if (body.customer_phone) {
      notifyOrderPlaced(orderNumber, body.customer_phone, subtotal).catch(() => {})
    }

    return NextResponse.json(
      {
        success: true,
        order: {
          ...order,
          order_number: orderNumber,
        },
        message: "Order completed successfully",
      },
      { status: 201 }
    )
  } catch (error) {
    console.error("Create order error:", error)
    return NextResponse.json(
      { error: "Failed to create order" },
      { status: 500 }
    )
  }
}

// Get order details
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const orderId = searchParams.get("order_id")

    if (!orderId || !isValidUUID(orderId)) {
      return NextResponse.json(
        { error: "Valid order_id (UUID) is required" },
        { status: 400 }
      )
    }

    const { data: order, error: orderError } = await supabase
      .from("orders")
      .select("*")
      .eq("id", orderId)
      .single()

    if (orderError) throw orderError

    const { data: items } = await supabase
      .from("order_items")
      .select("*")
      .eq("order_id", orderId)

    return NextResponse.json({
      order,
      items,
    })
  } catch (error) {
    console.error("Get order error:", error)
    return NextResponse.json(
      { error: "Failed to fetch order" },
      { status: 500 }
    )
  }
}

// Update order status
export async function PATCH(request: NextRequest) {
  try {
    const { order_id, status, payment_status } = await request.json()

    if (!isValidUUID(order_id)) {
      return NextResponse.json({ error: "Valid order_id (UUID) is required" }, { status: 400 })
    }

    if (status && !isValidOrderStatus(status)) {
      return NextResponse.json({ error: "Invalid order status" }, { status: 400 })
    }

    if (payment_status && !isValidPaymentStatus(payment_status)) {
      return NextResponse.json({ error: "Invalid payment status" }, { status: 400 })
    }

    const { data, error } = await supabase
      .from("orders")
      .update({
        status: status || undefined,
        payment_status: payment_status || undefined,
        updated_at: new Date().toISOString(),
      })
      .eq("id", order_id)
      .select()
      .single()

    if (error) throw error

    return NextResponse.json({
      success: true,
      order: data,
    })
  } catch (error) {
    console.error("Update order error:", error)
    return NextResponse.json(
      { error: "Failed to update order" },
      { status: 500 }
    )
  }
}
