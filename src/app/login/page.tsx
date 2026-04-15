"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { ArrowLeft, Lock, Phone, MessageSquare } from "lucide-react"

export default function CustomerLoginPage() {
  const router = useRouter()
  const [phone, setPhone] = useState("")
  const [password, setPassword] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [loginMode, setLoginMode] = useState<"password" | "otp">("password")
  const [otpCode, setOtpCode] = useState("")
  const [otpSent, setOtpSent] = useState(false)
  const [otpCountdown, setOtpCountdown] = useState(0)

  const handleLogin = async () => {
    setLoading(true)
    setError("")
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone_number: phone, pin: password, login_type: "customer" }),
      })
      const data = await response.json()
      if (response.ok) {
        router.push("/")
      } else {
        setError(data.error || "Login failed")
      }
    } catch {
      setError("Network error. Please try again.")
    } finally {
      setLoading(false)
    }
  }

  const handleSendOTP = async () => {
    setLoading(true)
    setError("")
    try {
      const res = await fetch("/api/auth/otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "send", phone }),
      })
      const data = await res.json()
      if (res.ok) {
        setOtpSent(true)
        setOtpCountdown(60)
        const timer = setInterval(() => {
          setOtpCountdown(prev => {
            if (prev <= 1) { clearInterval(timer); return 0 }
            return prev - 1
          })
        }, 1000)
      } else {
        setError(data.error || "Failed to send OTP")
      }
    } catch {
      setError("Network error. Please try again.")
    } finally {
      setLoading(false)
    }
  }

  const handleVerifyOTP = async () => {
    setLoading(true)
    setError("")
    try {
      const res = await fetch("/api/auth/otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "verify", phone, code: otpCode }),
      })
      const data = await res.json()
      if (res.ok) {
        router.push(data.redirect || "/")
      } else {
        setError(data.error || "Verification failed")
      }
    } catch {
      setError("Network error. Please try again.")
    } finally {
      setLoading(false)
    }
  }

  const canSubmitPassword = phone && password.length >= 6
  const canSubmitOTP = phone && otpCode.length === 6

  return (
    <div className="min-h-screen bg-[#faf8f5]">
      {/* Header */}
      <nav className="bg-white border-b border-[#e8e2da] sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <a href="/" className="flex items-center gap-2 text-[#8b8178] hover:text-[#2c2c2c] text-sm transition-colors">
            <ArrowLeft size={16} /> Back to Store
          </a>
          <a href="/" className="absolute left-1/2 -translate-x-1/2">
            <img src="/images/apex-logo-main.png" alt="Apex T-Shirts" className="h-10 object-contain" style={{ mixBlendMode: "multiply" }} />
          </a>
          <a href="/register" className="text-[#8b6f47] text-sm hover:underline">
            Create Account
          </a>
        </div>
      </nav>

      <div className="max-w-md mx-auto px-6 py-16">
        <div className="text-center mb-8">
          <h1 className="text-2xl font-serif text-[#2c2c2c] tracking-wide mb-2">Welcome Back</h1>
          <p className="text-[#8b8178] text-sm">Sign in to your Apex T-Shirts account.</p>
        </div>

        {/* Login mode toggle */}
        <div className="flex bg-[#f0ebe3] rounded-lg p-1 mb-6">
          <button
            onClick={() => { setLoginMode("password"); setError(""); setOtpSent(false) }}
            className={`flex-1 py-2 text-sm font-medium rounded-md transition-all ${loginMode === "password" ? "bg-white text-[#2c2c2c] shadow-sm" : "text-[#8b8178]"}`}
          >
            Password
          </button>
          <button
            onClick={() => { setLoginMode("otp"); setError("") }}
            className={`flex-1 py-2 text-sm font-medium rounded-md transition-all ${loginMode === "otp" ? "bg-white text-[#2c2c2c] shadow-sm" : "text-[#8b8178]"}`}
          >
            OTP Login
          </button>
        </div>

        <div className="bg-white border border-[#e8e2da] p-8 shadow-sm">
          <div className="space-y-5">
            <div>
              <label className="block text-sm font-medium text-[#5a4a3a] mb-2">Phone Number</label>
              <div className="relative">
                <Phone size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-[#8b8178]" />
                <input
                  type="tel"
                  placeholder="+260 97X XXXXXX"
                  value={phone}
                  onChange={(e) => { setPhone(e.target.value); setError("") }}
                  onKeyDown={(e) => e.key === "Enter" && loginMode === "password" && canSubmitPassword && handleLogin()}
                  className="w-full pl-12 pr-4 py-3 bg-[#faf8f5] border border-[#e8e2da] text-[#2c2c2c] placeholder-[#b0a89e] focus:outline-none focus:ring-2 focus:ring-[#8b6f47] focus:border-transparent transition-all"
                />
              </div>
            </div>

            {loginMode === "password" ? (
              <>
                <div>
                  <label className="block text-sm font-medium text-[#5a4a3a] mb-2">Password</label>
                  <div className="relative">
                    <Lock size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-[#8b8178]" />
                    <input
                      type="password"
                      placeholder="Enter your password"
                      value={password}
                      onChange={(e) => { setPassword(e.target.value); setError("") }}
                      onKeyDown={(e) => e.key === "Enter" && canSubmitPassword && handleLogin()}
                      className="w-full pl-12 pr-4 py-3 bg-[#faf8f5] border border-[#e8e2da] text-[#2c2c2c] placeholder-[#b0a89e] focus:outline-none focus:ring-2 focus:ring-[#8b6f47] focus:border-transparent transition-all"
                    />
                  </div>
                </div>

                {error && (
                  <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 text-sm">{error}</div>
                )}

                <button
                  onClick={handleLogin}
                  disabled={!canSubmitPassword || loading}
                  className="w-full py-3.5 bg-[#2c2c2c] text-white text-[13px] tracking-[0.2em] uppercase hover:bg-[#8b6f47] transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {loading ? "Signing in..." : "Sign In →"}
                </button>
              </>
            ) : (
              <>
                {!otpSent ? (
                  <>
                    {error && (
                      <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 text-sm">{error}</div>
                    )}

                    <button
                      onClick={handleSendOTP}
                      disabled={!phone || loading}
                      className="w-full py-3.5 bg-[#2c2c2c] text-white text-[13px] tracking-[0.2em] uppercase hover:bg-[#8b6f47] transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                    >
                      <MessageSquare size={16} />
                      {loading ? "Sending..." : "Send OTP"}
                    </button>

                    <p className="text-center text-[#8b8178] text-xs">
                      We&apos;ll send a 6-digit code to your phone via SMS.
                    </p>
                  </>
                ) : (
                  <>
                    <div>
                      <label className="block text-sm font-medium text-[#5a4a3a] mb-2">Enter 6-digit code</label>
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={6}
                        placeholder="000000"
                        value={otpCode}
                        onChange={(e) => { setOtpCode(e.target.value.replace(/\D/g, "")); setError("") }}
                        onKeyDown={(e) => e.key === "Enter" && canSubmitOTP && handleVerifyOTP()}
                        className="w-full px-4 py-3 bg-[#faf8f5] border border-[#e8e2da] text-[#2c2c2c] text-center text-2xl tracking-[0.5em] font-mono placeholder-[#b0a89e] focus:outline-none focus:ring-2 focus:ring-[#8b6f47] focus:border-transparent transition-all"
                      />
                    </div>

                    {error && (
                      <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 text-sm">{error}</div>
                    )}

                    <button
                      onClick={handleVerifyOTP}
                      disabled={!canSubmitOTP || loading}
                      className="w-full py-3.5 bg-[#2c2c2c] text-white text-[13px] tracking-[0.2em] uppercase hover:bg-[#8b6f47] transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {loading ? "Verifying..." : "Verify & Sign In →"}
                    </button>

                    <button
                      onClick={handleSendOTP}
                      disabled={otpCountdown > 0 || loading}
                      className="w-full text-center text-[#8b6f47] text-sm hover:underline disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {otpCountdown > 0 ? `Resend in ${otpCountdown}s` : "Resend OTP"}
                    </button>
                  </>
                )}
              </>
            )}

            <p className="text-center text-[#8b8178] text-sm">
              Don&apos;t have an account?{" "}
              <a href="/register" className="text-[#8b6f47] hover:underline">Create one</a>
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
