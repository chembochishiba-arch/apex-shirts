import { NextRequest, NextResponse } from "next/server"
import { getSupabaseAdmin } from "@/lib/supabase"
import { createSession, setSessionCookie } from "@/lib/session"

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { phone_number, password, name, company_name, address, email } = body

    if (!phone_number || !password || !name) {
      return NextResponse.json(
        { error: "Phone number, name, and password are required" },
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

    // Validate password (min 6 chars)
    if (password.length < 6) {
      return NextResponse.json(
        { error: "Password must be at least 6 characters" },
        { status: 400 }
      )
    }

    // Validate email if provided
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { error: "Invalid email format" },
        { status: 400 }
      )
    }

    // Validate name length
    const trimmedName = name.trim().slice(0, 100)
    if (trimmedName.length < 2) {
      return NextResponse.json(
        { error: "Name must be at least 2 characters" },
        { status: 400 }
      )
    }

    const supabaseAdmin = getSupabaseAdmin()

    // Check if phone already registered
    const { data: existing } = await supabaseAdmin
      .from("users")
      .select("id")
      .eq("phone_number", cleanPhone)
      .single()

    if (existing) {
      return NextResponse.json(
        { error: "An account with this phone number already exists" },
        { status: 409 }
      )
    }

    // Parse name into first/last
    const nameParts = trimmedName.split(/\s+/)
    const firstName = nameParts[0]
    const lastName = nameParts.slice(1).join(" ") || null

    // Create customer user
    const { data: user, error: createError } = await supabaseAdmin
      .from("users")
      .insert({
        phone_number: cleanPhone,
        first_name: firstName,
        last_name: lastName,
        email: email?.trim().toLowerCase() || null,
        role: "customer",
        pin_hash: password,
        outlet_id: null,
      })
      .select()
      .single()

    if (createError) {
      console.error("Registration error:", createError)
      return NextResponse.json(
        { error: "Failed to create account" },
        { status: 500 }
      )
    }

    // Store address and company in a metadata approach
    // For now, store company in last_name if provided as company
    if (company_name || address) {
      await supabaseAdmin
        .from("users")
        .update({
          ...(company_name ? { last_name: `${lastName || ""} (${company_name.trim().slice(0, 50)})`.trim() } : {}),
        })
        .eq("id", user.id)
    }

    // Create session (auto-login after registration)
    const token = await createSession({
      userId: user.id,
      role: "customer",
      phone: cleanPhone,
      name: trimmedName,
    })

    setSessionCookie(token)

    return NextResponse.json({
      success: true,
      user: {
        id: user.id,
        name: trimmedName,
        phone: cleanPhone,
        role: "customer",
      },
      message: "Account created successfully",
    }, { status: 201 })
  } catch (error) {
    console.error("Registration error:", error)
    return NextResponse.json(
      { error: "Registration failed" },
      { status: 500 }
    )
  }
}
