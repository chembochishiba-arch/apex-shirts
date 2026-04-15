"use client"

import { useState, useRef } from "react"
import { useRouter } from "next/navigation"
import { Play, Pause, Lock, ArrowLeft } from "lucide-react"

export default function StaffLoginPage() {
  const router = useRouter()
  const [phone, setPhone] = useState("")
  const [pin, setPin] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [videoPaused, setVideoPaused] = useState(false)
  const videoRef = useRef<HTMLVideoElement>(null)

  const handleLogin = async () => {
    setLoading(true)
    setError("")
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone_number: phone, pin, login_type: "staff" }),
      })
      const data = await response.json()
      if (response.ok) {
        router.push("/dashboard")
      } else {
        setError(data.error || "Login failed")
      }
    } catch (err) {
      setError("Network error. Please try again.")
    } finally {
      setLoading(false)
    }
  }

  const toggleVideo = () => {
    if (videoRef.current) {
      if (videoPaused) { videoRef.current.play() } else { videoRef.current.pause() }
      setVideoPaused(!videoPaused)
    }
  }

  return (
    <div className="min-h-screen relative overflow-hidden">
      {/* Background Video */}
      <video
        ref={videoRef}
        autoPlay
        muted
        loop
        playsInline
        preload="metadata"
        className="absolute inset-0 w-full h-full object-cover"
      >
        <source src="/video/lusaka-bg.mp4" type="video/mp4" />
      </video>
      <div className="absolute inset-0 bg-[#2c2c2c]/70" />

      <button
        onClick={toggleVideo}
        className="absolute bottom-6 right-6 z-20 w-10 h-10 bg-white/20 backdrop-blur-sm rounded-full flex items-center justify-center text-white hover:bg-white/30 transition-all"
      >
        {videoPaused ? <Play size={16} /> : <Pause size={16} />}
      </button>

      <div className="relative z-10 min-h-screen flex flex-col items-center justify-center p-4">
        {/* Back to store */}
        <a href="/" className="absolute top-6 left-6 flex items-center gap-2 text-white/50 hover:text-white/80 text-sm transition-colors">
          <ArrowLeft size={16} /> Back to Store
        </a>

        {/* Apex Logo */}
        <div className="mb-8 text-center">
          <div className="w-20 h-20 bg-white rounded-2xl overflow-hidden p-2 mx-auto shadow-2xl">
            <img src="/images/apex-logo-alt1.png" alt="Apex T-Shirts" className="w-full h-full object-contain" />
          </div>
          <p className="text-white/60 mt-4 text-xs tracking-[0.3em] uppercase">
            Staff Portal
          </p>
        </div>

        {/* Login Card */}
        <div className="w-full max-w-md bg-white/95 backdrop-blur-xl shadow-2xl p-8 border border-[#e8e2da]">
          <div className="space-y-5">
            <div className="text-center mb-2">
              <h2 className="text-xl font-serif text-[#2c2c2c] tracking-wide">Staff Login</h2>
              <p className="text-[#8b8178] text-sm mt-1">Sign in with your phone number &amp; PIN</p>
            </div>
            <div>
              <label className="block text-sm font-medium text-[#5a4a3a] mb-2">Phone Number</label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-[#8b8178]">🇿🇲</span>
                <input
                  type="tel"
                  placeholder="+260 XXX XXXXXX"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && phone && pin.length >= 4 && handleLogin()}
                  className="w-full pl-12 pr-4 py-3.5 bg-[#faf8f5] border border-[#e8e2da] text-[#2c2c2c] placeholder-[#b0a89e] focus:outline-none focus:ring-2 focus:ring-[#8b6f47] focus:border-transparent transition-all"
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-[#5a4a3a] mb-2">PIN</label>
              <div className="relative">
                <Lock size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-[#8b8178]" />
                <input
                  type="password"
                  placeholder="••••"
                  value={pin}
                  onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 6))}
                  onKeyDown={(e) => e.key === "Enter" && phone && pin.length >= 4 && handleLogin()}
                  maxLength={6}
                  className="w-full pl-12 pr-4 py-3.5 bg-[#faf8f5] border border-[#e8e2da] text-[#2c2c2c] placeholder-[#b0a89e] focus:outline-none focus:ring-2 focus:ring-[#8b6f47] focus:border-transparent transition-all tracking-[0.3em]"
                />
              </div>
            </div>

            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 text-sm">
                {error}
              </div>
            )}

            <button
              onClick={handleLogin}
              disabled={!phone || pin.length < 4 || loading}
              className="w-full py-3.5 bg-[#2c2c2c] text-white text-[13px] tracking-[0.2em] uppercase hover:bg-[#8b6f47] transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? "Signing in..." : "Sign In →"}
            </button>
          </div>
        </div>

        <p className="text-white/30 text-xs mt-8 tracking-wider">
          © 2026 Apex Shirts Ltd. Lusaka, Zambia
        </p>
      </div>
    </div>
  )
}
