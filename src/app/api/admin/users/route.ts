import { NextRequest, NextResponse } from "next/server"
import { getSupabaseAdmin } from "@/lib/supabase"
import { getSession } from "@/lib/session"
import { isValidUUID } from "@/lib/validation"

// GET: List all staff users (admin only)
export async function GET() {
  try {
    const session = await getSession()
    if (!session || session.role !== "admin") {
      return NextResponse.json({ error: "Admin access required" }, { status: 403 })
    }

    const supabase = getSupabaseAdmin()
    const { data: users, error } = await supabase
      .from("users")
      .select("id, phone_number, email, first_name, last_name, role, outlet_id, created_at")
      .in("role", ["admin", "cashier"])
      .order("created_at", { ascending: false })

    if (error) throw error

    return NextResponse.json({ users })
  } catch (error) {
    console.error("List staff error:", error)
    return NextResponse.json({ error: "Failed to fetch staff" }, { status: 500 })
  }
}

// POST: Create a new staff user (admin only)
export async function POST(request: NextRequest) {
  try {
    const session = await getSession()
    if (!session || session.role !== "admin") {
      return NextResponse.json({ error: "Admin access required" }, { status: 403 })
    }

    const { phone_number, first_name, last_name, role, pin, outlet_id } = await request.json()

    if (!phone_number || !first_name || !role || !pin) {
      return NextResponse.json(
        { error: "Phone number, first name, role, and PIN are required" },
        { status: 400 }
      )
    }

    const cleanPhone = phone_number.replace(/\s+/g, "")
    if (!/^(\+?260|0)\d{9}$/.test(cleanPhone)) {
      return NextResponse.json({ error: "Invalid Zambian phone number" }, { status: 400 })
    }

    if (!["admin", "cashier"].includes(role)) {
      return NextResponse.json({ error: "Role must be admin or cashier" }, { status: 400 })
    }

    if (!/^\d{4,6}$/.test(pin)) {
      return NextResponse.json({ error: "PIN must be 4-6 digits" }, { status: 400 })
    }

    if (outlet_id && !isValidUUID(outlet_id)) {
      return NextResponse.json({ error: "Invalid outlet_id" }, { status: 400 })
    }

    const supabase = getSupabaseAdmin()

    // Check if phone already exists
    const { data: existing } = await supabase
      .from("users")
      .select("id")
      .eq("phone_number", cleanPhone)
      .single()

    if (existing) {
      return NextResponse.json({ error: "Phone number already registered" }, { status: 409 })
    }

    const { data: user, error: createError } = await supabase
      .from("users")
      .insert({
        phone_number: cleanPhone,
        first_name: first_name.trim().slice(0, 50),
        last_name: (last_name || "").trim().slice(0, 50) || null,
        role,
        pin_hash: pin,
        outlet_id: outlet_id || "11111111-1111-1111-1111-111111111111",
      })
      .select("id, phone_number, first_name, last_name, role, outlet_id")
      .single()

    if (createError) throw createError

    return NextResponse.json({
      success: true,
      user,
      message: `${role} account created`,
    }, { status: 201 })
  } catch (error) {
    console.error("Create staff error:", error)
    return NextResponse.json({ error: "Failed to create staff account" }, { status: 500 })
  }
}

// PATCH: Update staff user (admin only)
export async function PATCH(request: NextRequest) {
  try {
    const session = await getSession()
    if (!session || session.role !== "admin") {
      return NextResponse.json({ error: "Admin access required" }, { status: 403 })
    }

    const { user_id, pin, role, outlet_id, first_name, last_name } = await request.json()

    if (!isValidUUID(user_id)) {
      return NextResponse.json({ error: "Valid user_id is required" }, { status: 400 })
    }

    const updates: Record<string, any> = { updated_at: new Date().toISOString() }

    if (pin) {
      if (!/^\d{4,6}$/.test(pin)) {
        return NextResponse.json({ error: "PIN must be 4-6 digits" }, { status: 400 })
      }
      updates.pin_hash = pin
    }

    if (role) {
      if (!["admin", "cashier"].includes(role)) {
        return NextResponse.json({ error: "Role must be admin or cashier" }, { status: 400 })
      }
      updates.role = role
    }

    if (outlet_id) {
      if (!isValidUUID(outlet_id)) {
        return NextResponse.json({ error: "Invalid outlet_id" }, { status: 400 })
      }
      updates.outlet_id = outlet_id
    }

    if (first_name) updates.first_name = first_name.trim().slice(0, 50)
    if (last_name !== undefined) updates.last_name = (last_name || "").trim().slice(0, 50) || null

    const supabase = getSupabaseAdmin()
    const { data, error } = await supabase
      .from("users")
      .update(updates)
      .eq("id", user_id)
      .in("role", ["admin", "cashier"])
      .select("id, phone_number, first_name, last_name, role, outlet_id")
      .single()

    if (error) throw error

    return NextResponse.json({ success: true, user: data })
  } catch (error) {
    console.error("Update staff error:", error)
    return NextResponse.json({ error: "Failed to update staff" }, { status: 500 })
  }
}

// DELETE: Remove staff user (admin only)
export async function DELETE(request: NextRequest) {
  try {
    const session = await getSession()
    if (!session || session.role !== "admin") {
      return NextResponse.json({ error: "Admin access required" }, { status: 403 })
    }

    const { user_id } = await request.json()

    if (!isValidUUID(user_id)) {
      return NextResponse.json({ error: "Valid user_id is required" }, { status: 400 })
    }

    // Prevent self-deletion
    if (user_id === session.userId) {
      return NextResponse.json({ error: "Cannot delete your own account" }, { status: 400 })
    }

    const supabase = getSupabaseAdmin()
    const { error } = await supabase
      .from("users")
      .delete()
      .eq("id", user_id)
      .in("role", ["admin", "cashier"])

    if (error) throw error

    return NextResponse.json({ success: true, message: "Staff account removed" })
  } catch (error) {
    console.error("Delete staff error:", error)
    return NextResponse.json({ error: "Failed to delete staff" }, { status: 500 })
  }
}
