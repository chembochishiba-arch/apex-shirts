import { NextRequest, NextResponse } from "next/server"
import { getSupabaseAdmin } from "@/lib/supabase"
import { isValidUUID } from "@/lib/validation"

const supabase = getSupabaseAdmin()

const VALID_TABLES = ["expenses", "budgets", "forecasts", "acquisitions"] as const
type FinanceTable = typeof VALID_TABLES[number]

function getTable(request: NextRequest): FinanceTable | null {
  const { searchParams } = new URL(request.url)
  const table = searchParams.get("table") as FinanceTable | null
  if (!table || !VALID_TABLES.includes(table)) return null
  return table
}

export async function GET(request: NextRequest) {
  try {
    const table = getTable(request)
    if (!table) {
      return NextResponse.json({ error: "Valid table param required: expenses, budgets, forecasts, acquisitions" }, { status: 400 })
    }

    const { searchParams } = new URL(request.url)
    const period = searchParams.get("period")
    const category = searchParams.get("category")

    let query = supabase.from(table).select("*").order("created_at", { ascending: false })

    if (period) {
      if (table === "expenses") {
        query = query.gte("expense_date", period + "-01").lte("expense_date", period + "-31")
      } else if (table === "budgets" || table === "forecasts") {
        query = query.eq("period", period)
      }
    }

    if (category && (table === "expenses" || table === "budgets" || table === "acquisitions")) {
      query = query.eq("category", category)
    }

    const { data, error } = await query

    if (error) throw error

    return NextResponse.json({ data })
  } catch (error) {
    console.error("Finance GET error:", error)
    return NextResponse.json({ error: "Failed to fetch data" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const table = getTable(request)
    if (!table) {
      return NextResponse.json({ error: "Valid table param required" }, { status: 400 })
    }

    const body = await request.json()

    // Basic validation per table
    if (table === "expenses") {
      if (!body.category || !body.amount || !body.expense_date) {
        return NextResponse.json({ error: "category, amount, and expense_date are required" }, { status: 400 })
      }
      if (body.amount <= 0) return NextResponse.json({ error: "Amount must be positive" }, { status: 400 })
    }

    if (table === "budgets") {
      if (!body.category || !body.amount_planned || !body.period) {
        return NextResponse.json({ error: "category, amount_planned, and period are required" }, { status: 400 })
      }
    }

    if (table === "forecasts") {
      if (!body.type || !body.amount_projected || !body.period) {
        return NextResponse.json({ error: "type, amount_projected, and period are required" }, { status: 400 })
      }
    }

    if (table === "acquisitions") {
      if (!body.item_name || !body.amount) {
        return NextResponse.json({ error: "item_name and amount are required" }, { status: 400 })
      }
    }

    const { data, error } = await supabase.from(table).insert(body).select().single()

    if (error) throw error

    return NextResponse.json({ data }, { status: 201 })
  } catch (error) {
    console.error("Finance POST error:", error)
    return NextResponse.json({ error: "Failed to create record" }, { status: 500 })
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const table = getTable(request)
    if (!table) {
      return NextResponse.json({ error: "Valid table param required" }, { status: 400 })
    }

    const body = await request.json()
    const { id, ...updates } = body

    if (!id || !isValidUUID(id)) {
      return NextResponse.json({ error: "Valid id (UUID) is required" }, { status: 400 })
    }

    updates.updated_at = new Date().toISOString()

    const { data, error } = await supabase.from(table).update(updates).eq("id", id).select().single()

    if (error) throw error

    return NextResponse.json({ data })
  } catch (error) {
    console.error("Finance PATCH error:", error)
    return NextResponse.json({ error: "Failed to update record" }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const table = getTable(request)
    if (!table) {
      return NextResponse.json({ error: "Valid table param required" }, { status: 400 })
    }

    const { searchParams } = new URL(request.url)
    const id = searchParams.get("id")

    if (!id || !isValidUUID(id)) {
      return NextResponse.json({ error: "Valid id (UUID) is required" }, { status: 400 })
    }

    const { error } = await supabase.from(table).delete().eq("id", id)

    if (error) throw error

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Finance DELETE error:", error)
    return NextResponse.json({ error: "Failed to delete record" }, { status: 500 })
  }
}
