import { supabase } from "./supabase"
import type { InventoryBatch, InventoryMovement } from "@/types"

export const generateBatchCode = (outletId: string): string => {
  const date = new Date()
  const dateStr = date.toISOString().split("T")[0].replace(/-/g, "")
  const timestamp = Date.now()
  return `${outletId}-${dateStr}-${timestamp}`
}

export const addInventoryBatch = async (
  productId: string,
  outletId: string,
  quantity: number,
  unitCost: number
): Promise<InventoryBatch> => {
  const batchCode = generateBatchCode(outletId)

  const { data, error } = await supabase
    .from("inventory_batches")
    .insert({
      batch_code: batchCode,
      product_id: productId,
      outlet_id: outletId,
      quantity,
      unit_cost: unitCost,
      received_date: new Date().toISOString(),
    })
    .select()
    .single()

  if (error) throw error
  return data as InventoryBatch
}

export const recordInventoryMovement = async (
  batchId: string,
  type: "in" | "out" | "adjustment",
  quantity: number,
  reference: string
): Promise<InventoryMovement> => {
  const { data, error } = await supabase
    .from("inventory_movements")
    .insert({
      batch_id: batchId,
      type,
      quantity,
      reference,
    })
    .select()
    .single()

  if (error) throw error
  return data as InventoryMovement
}

export const getAvailableStock = async (
  productId: string,
  outletId: string
): Promise<number> => {
  const { data: batches, error: batchError } = await supabase
    .from("inventory_batches")
    .select("id, quantity")
    .eq("product_id", productId)
    .eq("outlet_id", outletId)
    .order("received_date", { ascending: true }) // FIFO

  if (batchError) throw batchError

  if (!batches || batches.length === 0) return 0

  let totalStock = 0
  for (const batch of batches) {
    const { data: movements, error: movError } = await supabase
      .from("inventory_movements")
      .select("quantity, type")
      .eq("batch_id", batch.id)

    if (movError) throw movError

    let batchStock = batch.quantity
    for (const movement of movements || []) {
      if (movement.type === "out" || movement.type === "adjustment") {
        batchStock -= movement.quantity
      } else if (movement.type === "in") {
        batchStock += movement.quantity
      }
    }
    totalStock += batchStock
  }

  return totalStock
}

export const getLowStockItems = async (
  outletId: string,
  threshold: number = 20
): Promise<Array<{ productId: string; stock: number }>> => {
  const { data: products, error: prodError } = await supabase
    .from("products")
    .select("id")

  if (prodError) throw prodError

  const lowStockItems = []

  for (const product of products || []) {
    const stock = await getAvailableStock(product.id, outletId)
    if (stock <= threshold) {
      lowStockItems.push({ productId: product.id, stock })
    }
  }

  return lowStockItems
}
