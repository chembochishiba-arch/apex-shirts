import { NextRequest, NextResponse } from "next/server"
import { getSupabaseAdmin } from "@/lib/supabase"

const supabase = getSupabaseAdmin()
import { isValidUUID, isPositiveNumber, isValidPaymentMethod, sanitizeString } from "@/lib/validation"

// Process payment
export async function POST(request: NextRequest) {
  try {
    const {
      order_id,
      amount,
      payment_method,
      phone_number,
      reference,
    } = await request.json()

    if (!isValidUUID(order_id)) {
      return NextResponse.json({ error: "Valid order_id (UUID) is required" }, { status: 400 })
    }

    if (!isPositiveNumber(amount)) {
      return NextResponse.json({ error: "Amount must be a positive number" }, { status: 400 })
    }

    if (!isValidPaymentMethod(payment_method)) {
      return NextResponse.json({ error: "Invalid payment method" }, { status: 400 })
    }

    // Create payment record
    const isCash = payment_method === "cash"
    const { data: payment, error } = await supabase
      .from("payments")
      .insert({
        order_id,
        amount,
        currency: "ZMW",
        payment_method,
        phone_number: sanitizeString(phone_number, 20),
        reference: sanitizeString(reference, 100),
        status: isCash ? "completed" : "pending",
      })
      .select()
      .single()

    if (error) throw error

    // Cash payments are confirmed immediately
    if (isCash) {
      await supabase
        .from("orders")
        .update({ payment_status: "paid" })
        .eq("id", order_id)

      return NextResponse.json({
        success: true,
        payment,
        message: "Cash payment recorded",
      })
    }

    // For non-cash methods, payment stays pending until confirmed
    // TODO: Integrate with Pesapal for mobile money / card processing
    return NextResponse.json({
      success: true,
      payment,
      message: "Payment initiated — awaiting confirmation",
    })
  } catch (error) {
    console.error("Payment error:", error)
    return NextResponse.json(
      { error: "Failed to process payment" },
      { status: 500 }
    )
  }
}

// Get payment status
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const paymentId = searchParams.get("payment_id")
    const orderId = searchParams.get("order_id")

    let query = supabase.from("payments").select("*")

    if (paymentId) {
      if (!isValidUUID(paymentId)) {
        return NextResponse.json({ error: "Invalid payment_id" }, { status: 400 })
      }
      query = query.eq("id", paymentId)
    } else if (orderId) {
      if (!isValidUUID(orderId)) {
        return NextResponse.json({ error: "Invalid order_id" }, { status: 400 })
      }
      query = query.eq("order_id", orderId)
    } else {
      return NextResponse.json(
        { error: "payment_id or order_id is required" },
        { status: 400 }
      )
    }

    const { data, error } = await query

    if (error) throw error

    return NextResponse.json({
      payments: data,
    })
  } catch (error) {
    console.error("Get payment error:", error)
    return NextResponse.json(
      { error: "Failed to fetch payment" },
      { status: 500 }
    )
  }
}

// Confirm a pending payment (staff action)
export async function PATCH(request: NextRequest) {
  try {
    const { payment_id, status } = await request.json()

    if (!isValidUUID(payment_id)) {
      return NextResponse.json({ error: "Valid payment_id (UUID) is required" }, { status: 400 })
    }

    if (!status || !["completed", "failed", "refunded"].includes(status)) {
      return NextResponse.json({ error: "Status must be completed, failed, or refunded" }, { status: 400 })
    }

    const { data: payment, error } = await supabase
      .from("payments")
      .update({ status })
      .eq("id", payment_id)
      .select()
      .single()

    if (error) throw error

    // Update order payment_status accordingly
    if (status === "completed") {
      await supabase
        .from("orders")
        .update({ payment_status: "paid" })
        .eq("id", payment.order_id)
    } else if (status === "failed" || status === "refunded") {
      await supabase
        .from("orders")
        .update({ payment_status: status })
        .eq("id", payment.order_id)
    }

    return NextResponse.json({
      success: true,
      payment,
      message: `Payment ${status}`,
    })
  } catch (error) {
    console.error("Update payment error:", error)
    return NextResponse.json(
      { error: "Failed to update payment" },
      { status: 500 }
    )
  }
}
