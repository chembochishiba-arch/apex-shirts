import { NextRequest, NextResponse } from "next/server"
import { getSupabaseAdmin } from "@/lib/supabase"
import { createSession, setSessionCookie, clearSessionCookie, getSession } from "@/lib/session"

// POST: Staff login with phone + PIN
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { phone_number, pin, action } = body

    // Logout action
    if (action === "logout") {
      clearSessionCookie()
      return NextResponse.json({ success: true, message: "Logged out" })
    }

    // Login action
    if (!phone_number || !pin) {
      return NextResponse.json(
        { error: "Phone number and PIN/password are required" },
        { status: 400 }
      )
    }

    // Validate phone format (Zambian)
    const cleanPhone = phone_number.replace(/\s+/g, "")
    if (!/^(\+?260|0)\d{9}$/.test(cleanPhone)) {
      return NextResponse.json(
        { error: "Invalid Zambian phone number" },
        { status: 400 }
      )
    }

    // Determine login type: staff (PIN) vs customer (password)
    const loginType = body.login_type || "staff"

    const supabaseAdmin = getSupabaseAdmin()

    if (loginType === "customer") {
      // Customer login with phone + password
      const { data: user, error: userError } = await supabaseAdmin
        .from("users")
        .select("*")
        .eq("phone_number", cleanPhone)
        .eq("role", "customer")
        .single()

      if (userError || !user) {
        return NextResponse.json(
          { error: "Invalid phone number or password" },
          { status: 401 }
        )
      }

      if (!user.pin_hash || user.pin_hash !== pin) {
        return NextResponse.json(
          { error: "Invalid phone number or password" },
          { status: 401 }
        )
      }

      const token = await createSession({
        userId: user.id,
        role: "customer",
        phone: user.phone_number,
        name: `${user.first_name || ""} ${user.last_name || ""}`.trim() || "Customer",
      })

      setSessionCookie(token)

      return NextResponse.json({
        success: true,
        user: {
          id: user.id,
          name: `${user.first_name || ""} ${user.last_name || ""}`.trim(),
          role: "customer",
        },
        message: "Login successful",
      })
    }

    // Staff login: validate PIN format (4-6 digits)
    if (!/^\d{4,6}$/.test(pin)) {
      return NextResponse.json(
        { error: "PIN must be 4-6 digits" },
        { status: 400 }
      )
    }

    // Look up staff member
    const { data: user, error: userError } = await supabaseAdmin
      .from("users")
      .select("*")
      .eq("phone_number", cleanPhone)
      .in("role", ["admin", "cashier"])
      .single()

    if (userError || !user) {
      return NextResponse.json(
        { error: "Invalid credentials" },
        { status: 401 }
      )
    }

    // Check PIN: first try pin_hash from DB, then fall back to env STAFF_DEFAULT_PIN
    const validPin = user.pin_hash
      ? user.pin_hash === pin
      : pin === (process.env.STAFF_DEFAULT_PIN || "")

    if (!validPin) {
      return NextResponse.json(
        { error: "Invalid credentials" },
        { status: 401 }
      )
    }

    // Create session
    const token = await createSession({
      userId: user.id,
      role: user.role,
      phone: user.phone_number,
      name: `${user.first_name || ""} ${user.last_name || ""}`.trim() || "Staff",
      outletId: user.outlet_id,
    })

    setSessionCookie(token)

    return NextResponse.json({
      success: true,
      user: {
        id: user.id,
        name: `${user.first_name || ""} ${user.last_name || ""}`.trim(),
        role: user.role,
        outlet_id: user.outlet_id,
      },
      message: "Login successful",
    })
  } catch (error) {
    console.error("Auth error:", error)
    return NextResponse.json(
      { error: "Authentication failed" },
      { status: 500 }
    )
  }
}

// GET: Check current session
export async function GET() {
  try {
    const session = await getSession()
    if (!session) {
      return NextResponse.json({ authenticated: false }, { status: 401 })
    }
    return NextResponse.json({
      authenticated: true,
      user: {
        userId: session.userId,
        role: session.role,
        name: session.name,
        phone: session.phone,
      },
    })
  } catch {
    return NextResponse.json({ authenticated: false }, { status: 401 })
  }
}
