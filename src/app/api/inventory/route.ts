import { NextRequest, NextResponse } from "next/server"
import { getSupabaseAdmin } from "@/lib/supabase"

const supabase = getSupabaseAdmin()
import { isValidUUID, isPositiveNumber, isPositiveInteger } from "@/lib/validation"

// Get stock for a product at an outlet
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const productId = searchParams.get("product_id")
    const outletId = searchParams.get("outlet_id")

    if (!isValidUUID(productId) || !isValidUUID(outletId)) {
      return NextResponse.json(
        { error: "Valid product_id and outlet_id (UUID) are required" },
        { status: 400 }
      )
    }

    // Get all batches for this product at outlet (FIFO - oldest first)
    const { data: batches, error } = await supabase
      .from("inventory_batches")
      .select("*")
      .eq("product_id", productId)
      .eq("outlet_id", outletId)
      .order("received_date", { ascending: true })

    if (error) throw error

    // Calculate current stock
    let totalStock = 0
    for (const batch of batches || []) {
      const { data: movements } = await supabase
        .from("inventory_movements")
        .select("quantity, type")
        .eq("batch_id", batch.id)

      let batchStock = batch.quantity
      for (const movement of movements || []) {
        if (movement.type === "out") batchStock -= movement.quantity
        if (movement.type === "in") batchStock += movement.quantity
      }
      totalStock += batchStock
    }

    return NextResponse.json({
      product_id: productId,
      outlet_id: outletId,
      total_stock: totalStock,
      batches,
    })
  } catch (error) {
    console.error("Stock check error:", error)
    return NextResponse.json(
      { error: "Failed to fetch stock" },
      { status: 500 }
    )
  }
}

// Add new inventory batch
export async function POST(request: NextRequest) {
  try {
    const {
      product_id,
      outlet_id,
      quantity,
      unit_cost,
      batch_code,
    } = await request.json()

    if (!isValidUUID(product_id) || !isValidUUID(outlet_id)) {
      return NextResponse.json(
        { error: "Valid product_id and outlet_id (UUID) are required" },
        { status: 400 }
      )
    }

    if (!isPositiveInteger(quantity) || !isPositiveNumber(unit_cost)) {
      return NextResponse.json(
        { error: "quantity must be a positive integer, unit_cost must be a positive number" },
        { status: 400 }
      )
    }

    const { data, error } = await supabase
      .from("inventory_batches")
      .insert({
        batch_code: batch_code || `BATCH-${Date.now()}`,
        product_id,
        outlet_id,
        quantity,
        unit_cost,
        received_date: new Date().toISOString(),
      })
      .select()
      .single()

    if (error) throw error

    return NextResponse.json(
      {
        success: true,
        message: "Inventory batch added",
        batch: data,
      },
      { status: 201 }
    )
  } catch (error) {
    console.error("Add inventory error:", error)
    return NextResponse.json(
      { error: "Failed to add inventory" },
      { status: 500 }
    )
  }
}
