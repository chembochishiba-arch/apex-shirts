import { NextRequest, NextResponse } from "next/server"
import { generateOTP, storeOTP, verifyOTP, createOrUpdateUser } from "@/lib/auth"

// Send OTP to phone number
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { phone_number, action, otp } = body

    if (!phone_number) {
      return NextResponse.json(
        { error: "Phone number is required" },
        { status: 400 }
      )
    }

    if (action === "send") {
      const otp = generateOTP()
      await storeOTP(phone_number, otp)

      // TODO: Send OTP via Twilio
      console.log(`OTP for ${phone_number}: ${otp}`)

      return NextResponse.json({
        success: true,
        message: "OTP sent successfully",
      })
    }

    if (action === "verify") {
      const isValid = await verifyOTP(phone_number, otp)

      if (!isValid) {
        return NextResponse.json(
          { error: "Invalid or expired OTP" },
          { status: 401 }
        )
      }

      // Create or update user
      const user = await createOrUpdateUser(
        phone_number,
        "", // firstName will be updated later
        "", // lastName
      )

      return NextResponse.json({
        success: true,
        user,
        message: "Phone verified successfully",
      })
    }

    return NextResponse.json(
      { error: "Invalid action" },
      { status: 400 }
    )
  } catch (error) {
    console.error("OTP error:", error)
    return NextResponse.json(
      { error: "Failed to process OTP" },
      { status: 500 }
    )
  }
}
