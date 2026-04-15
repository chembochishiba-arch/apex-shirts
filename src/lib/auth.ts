import { supabase } from "./supabase"
import type { User } from "@/types"

export const generateOTP = (): string => {
  return Math.floor(100000 + Math.random() * 900000).toString()
}

export const storeOTP = async (phoneNumber: string, otp: string) => {
  // Store OTP with 5-minute expiration
  const expiresAt = new Date(Date.now() + 5 * 60 * 1000)
  
  const { error } = await supabase
    .from("otp_sequences")
    .upsert({
      phone_number: phoneNumber,
      otp_code: otp,
      expires_at: expiresAt.toISOString(),
      created_at: new Date().toISOString(),
    })

  if (error) throw error
}

export const verifyOTP = async (phoneNumber: string, otp: string) => {
  const { data, error } = await supabase
    .from("otp_sequences")
    .select("*")
    .eq("phone_number", phoneNumber)
    .eq("otp_code", otp)
    .gt("expires_at", new Date().toISOString())
    .single()

  if (error || !data) return false
  return true
}

export const createOrUpdateUser = async (
  phoneNumber: string,
  firstName: string,
  lastName: string,
  email?: string
): Promise<User> => {
  const { data, error } = await supabase
    .from("users")
    .upsert({
      phone_number: phoneNumber,
      first_name: firstName,
      last_name: lastName,
      email,
      role: "customer",
      updated_at: new Date().toISOString(),
    })
    .select()
    .single()

  if (error) throw error
  return data as User
}

export const getCurrentUser = async (): Promise<User | null> => {
  try {
    const { data } = await supabase.auth.getSession()
    if (!data.session) return null

    const { data: user, error } = await supabase
      .from("users")
      .select("*")
      .eq("id", data.session.user.id)
      .single()

    if (error) return null
    return user as User
  } catch {
    return null
  }
}
