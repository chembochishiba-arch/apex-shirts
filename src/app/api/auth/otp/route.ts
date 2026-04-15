import { NextRequest, NextResponse } from "next/server"
import { getSupabaseAdmin } from "@/lib/supabase"

const TWILIO_SID = process.env.TWILIO_ACCOUNT_SID
const TWILIO_AUTH = process.env.TWILIO_AUTH_TOKEN
const TWILIO_PHONE = process.env.TWILIO_PHONE_NUMBER

// In-memory OTP store (use Redis/DB in production at scale)
const otpStore = new Map<string, { code: string; expires: number; attempts: number }>()

// Rate limit: max 3 OTP requests per phone per 10 minutes
const rateLimitStore = new Map<string, { count: number; resetAt: number }>()

function generateOTP(): string {
  return String(Math.floor(100000 + Math.random() * 900000))
}

function checkRateLimit(phone: string): boolean {
  const now = Date.now()
  const entry = rateLimitStore.get(phone)
  if (!entry || now > entry.resetAt) {
    rateLimitStore.set(phone, { count: 1, resetAt: now + 600000 }) // 10 min window
    return true
  }
  if (entry.count >= 3) return false
  entry.count++
  return true
}

async function sendOTPviaSMS(phone: string, code: string): Promise<boolean> {
  if (!TWILIO_SID || !TWILIO_AUTH || !TWILIO_PHONE) {
    console.log(`[OTP] Twilio not configured. OTP for ${phone}: ${code}`)
    return true // Allow in dev mode
  }

  const url = `https://api.twilio.com/2010-04-01/Accounts/${TWILIO_SID}/Messages.json`
  const params = new URLSearchParams({
    To: phone,
    From: TWILIO_PHONE,
    Body: `Your Apex Shirts verification code is: ${code}. Valid for 5 minutes.`,
  })

  const res = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: "Basic " + btoa(`${TWILIO_SID}:${TWILIO_AUTH}`),
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: params.toString(),
  })

  return res.ok
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { action, phone, code } = body

    if (!phone || typeof phone !== "string" || !/^\+\d{10,15}$/.test(phone)) {
      return NextResponse.json({ error: "Valid phone number required (e.g. +260...)" }, { status: 400 })
    }

    if (action === "send") {
      // Rate limit check
      if (!checkRateLimit(phone)) {
        return NextResponse.json({ error: "Too many OTP requests. Try again in 10 minutes." }, { status: 429 })
      }

      // Check if user exists
      const supabase = getSupabaseAdmin()
      const { data: user } = await supabase
        .from("users")
        .select("id, role")
        .eq("phone_number", phone)
        .single()

      if (!user) {
        return NextResponse.json({ error: "No account found with this phone number" }, { status: 404 })
      }

      const otp = generateOTP()
      otpStore.set(phone, {
        code: otp,
        expires: Date.now() + 300000, // 5 minutes
        attempts: 0,
      })

      const sent = await sendOTPviaSMS(phone, otp)
      if (!sent) {
        return NextResponse.json({ error: "Failed to send OTP. Try again." }, { status: 500 })
      }

      return NextResponse.json({ success: true, message: "OTP sent to your phone" })
    }

    if (action === "verify") {
      if (!code || typeof code !== "string" || !/^\d{6}$/.test(code)) {
        return NextResponse.json({ error: "Valid 6-digit OTP required" }, { status: 400 })
      }

      const entry = otpStore.get(phone)
      if (!entry) {
        return NextResponse.json({ error: "No OTP found. Request a new one." }, { status: 400 })
      }

      if (Date.now() > entry.expires) {
        otpStore.delete(phone)
        return NextResponse.json({ error: "OTP expired. Request a new one." }, { status: 400 })
      }

      if (entry.attempts >= 5) {
        otpStore.delete(phone)
        return NextResponse.json({ error: "Too many attempts. Request a new OTP." }, { status: 429 })
      }

      entry.attempts++

      if (entry.code !== code) {
        return NextResponse.json({ error: "Invalid OTP" }, { status: 401 })
      }

      // OTP valid — create session
      otpStore.delete(phone)

      const supabase = getSupabaseAdmin()
      const { data: user } = await supabase
        .from("users")
        .select("id, first_name, last_name, role, phone_number")
        .eq("phone_number", phone)
        .single()

      if (!user) {
        return NextResponse.json({ error: "User not found" }, { status: 404 })
      }

      const fullName = `${user.first_name || ""} ${user.last_name || ""}`.trim() || "Customer"

      // Import session creation
      const { createSession, setSessionCookie } = await import("@/lib/session")
      
      const token = await createSession({
        userId: user.id,
        role: user.role as "admin" | "cashier" | "customer",
        phone: user.phone_number,
        name: fullName,
      })

      setSessionCookie(token)

      return NextResponse.json({
        success: true,
        user: { id: user.id, name: fullName, role: user.role },
        redirect: user.role === "customer" ? "/" : "/dashboard",
      })
    }

    return NextResponse.json({ error: "Invalid action. Use 'send' or 'verify'." }, { status: 400 })
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "OTP error" }, { status: 500 })
  }
}
