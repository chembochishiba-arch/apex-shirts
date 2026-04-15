"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { ArrowLeft, User, Lock, Phone, Mail, MapPin, Building } from "lucide-react"

export default function RegisterPage() {
  const router = useRouter()
  const [form, setForm] = useState({
    phone_number: "",
    name: "",
    company_name: "",
    address: "",
    email: "",
    password: "",
    confirmPassword: "",
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")

  const updateField = (field: string, value: string) => {
    setForm(prev => ({ ...prev, [field]: value }))
    setError("")
  }

  const handleRegister = async () => {
    if (form.password !== form.confirmPassword) {
      setError("Passwords don't match")
      return
    }

    setLoading(true)
    setError("")
    try {
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phone_number: form.phone_number,
          name: form.name,
          company_name: form.company_name || undefined,
          address: form.address || undefined,
          email: form.email || undefined,
          password: form.password,
        }),
      })
      const data = await response.json()
      if (response.ok) {
        router.push("/")
      } else {
        setError(data.error || "Registration failed")
      }
    } catch {
      setError("Network error. Please try again.")
    } finally {
      setLoading(false)
    }
  }

  const canSubmit = form.phone_number && form.name && form.password.length >= 6 && form.password === form.confirmPassword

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
          <a href="/login" className="text-[#8b6f47] text-sm hover:underline">
            Already have an account? Sign In
          </a>
        </div>
      </nav>

      <div className="max-w-lg mx-auto px-6 py-12">
        <div className="text-center mb-8">
          <h1 className="text-2xl font-serif text-[#2c2c2c] tracking-wide mb-2">Create Your Account</h1>
          <p className="text-[#8b8178] text-sm">Join Apex T-Shirts to shop, track orders, and enjoy exclusive offers.</p>
        </div>

        <div className="bg-white border border-[#e8e2da] p-8 shadow-sm">
          <div className="space-y-5">
            {/* Phone Number (required) */}
            <div>
              <label className="block text-sm font-medium text-[#5a4a3a] mb-2">
                Phone Number <span className="text-red-400">*</span>
              </label>
              <div className="relative">
                <Phone size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-[#8b8178]" />
                <input
                  type="tel"
                  placeholder="+260 97X XXXXXX"
                  value={form.phone_number}
                  onChange={(e) => updateField("phone_number", e.target.value)}
                  className="w-full pl-12 pr-4 py-3 bg-[#faf8f5] border border-[#e8e2da] text-[#2c2c2c] placeholder-[#b0a89e] focus:outline-none focus:ring-2 focus:ring-[#8b6f47] focus:border-transparent transition-all"
                />
              </div>
            </div>

            {/* Full Name (required) */}
            <div>
              <label className="block text-sm font-medium text-[#5a4a3a] mb-2">
                Full Name <span className="text-red-400">*</span>
              </label>
              <div className="relative">
                <User size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-[#8b8178]" />
                <input
                  type="text"
                  placeholder="John Mwale"
                  value={form.name}
                  onChange={(e) => updateField("name", e.target.value)}
                  className="w-full pl-12 pr-4 py-3 bg-[#faf8f5] border border-[#e8e2da] text-[#2c2c2c] placeholder-[#b0a89e] focus:outline-none focus:ring-2 focus:ring-[#8b6f47] focus:border-transparent transition-all"
                />
              </div>
            </div>

            {/* Company (optional) */}
            <div>
              <label className="block text-sm font-medium text-[#5a4a3a] mb-2">
                Company / Organization <span className="text-[#b0a89e] text-xs">(optional)</span>
              </label>
              <div className="relative">
                <Building size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-[#8b8178]" />
                <input
                  type="text"
                  placeholder="e.g. ABC Limited"
                  value={form.company_name}
                  onChange={(e) => updateField("company_name", e.target.value)}
                  className="w-full pl-12 pr-4 py-3 bg-[#faf8f5] border border-[#e8e2da] text-[#2c2c2c] placeholder-[#b0a89e] focus:outline-none focus:ring-2 focus:ring-[#8b6f47] focus:border-transparent transition-all"
                />
              </div>
            </div>

            {/* Address (optional) */}
            <div>
              <label className="block text-sm font-medium text-[#5a4a3a] mb-2">
                Address / Location <span className="text-[#b0a89e] text-xs">(optional)</span>
              </label>
              <div className="relative">
                <MapPin size={16} className="absolute left-4 top-3 text-[#8b8178]" />
                <input
                  type="text"
                  placeholder="e.g. Plot 123, Cairo Road, Lusaka"
                  value={form.address}
                  onChange={(e) => updateField("address", e.target.value)}
                  className="w-full pl-12 pr-4 py-3 bg-[#faf8f5] border border-[#e8e2da] text-[#2c2c2c] placeholder-[#b0a89e] focus:outline-none focus:ring-2 focus:ring-[#8b6f47] focus:border-transparent transition-all"
                />
              </div>
            </div>

            {/* Email (optional) */}
            <div>
              <label className="block text-sm font-medium text-[#5a4a3a] mb-2">
                Email <span className="text-[#b0a89e] text-xs">(optional)</span>
              </label>
              <div className="relative">
                <Mail size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-[#8b8178]" />
                <input
                  type="email"
                  placeholder="john@example.com"
                  value={form.email}
                  onChange={(e) => updateField("email", e.target.value)}
                  className="w-full pl-12 pr-4 py-3 bg-[#faf8f5] border border-[#e8e2da] text-[#2c2c2c] placeholder-[#b0a89e] focus:outline-none focus:ring-2 focus:ring-[#8b6f47] focus:border-transparent transition-all"
                />
              </div>
            </div>

            {/* Password (required) */}
            <div>
              <label className="block text-sm font-medium text-[#5a4a3a] mb-2">
                Password <span className="text-red-400">*</span>
              </label>
              <div className="relative">
                <Lock size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-[#8b8178]" />
                <input
                  type="password"
                  placeholder="Min 6 characters"
                  value={form.password}
                  onChange={(e) => updateField("password", e.target.value)}
                  className="w-full pl-12 pr-4 py-3 bg-[#faf8f5] border border-[#e8e2da] text-[#2c2c2c] placeholder-[#b0a89e] focus:outline-none focus:ring-2 focus:ring-[#8b6f47] focus:border-transparent transition-all"
                />
              </div>
            </div>

            {/* Confirm Password */}
            <div>
              <label className="block text-sm font-medium text-[#5a4a3a] mb-2">
                Confirm Password <span className="text-red-400">*</span>
              </label>
              <div className="relative">
                <Lock size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-[#8b8178]" />
                <input
                  type="password"
                  placeholder="Re-enter password"
                  value={form.confirmPassword}
                  onChange={(e) => updateField("confirmPassword", e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && canSubmit && handleRegister()}
                  className="w-full pl-12 pr-4 py-3 bg-[#faf8f5] border border-[#e8e2da] text-[#2c2c2c] placeholder-[#b0a89e] focus:outline-none focus:ring-2 focus:ring-[#8b6f47] focus:border-transparent transition-all"
                />
              </div>
              {form.confirmPassword && form.password !== form.confirmPassword && (
                <p className="text-red-500 text-xs mt-1">Passwords don&apos;t match</p>
              )}
            </div>

            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 text-sm">
                {error}
              </div>
            )}

            <button
              onClick={handleRegister}
              disabled={!canSubmit || loading}
              className="w-full py-3.5 bg-[#2c2c2c] text-white text-[13px] tracking-[0.2em] uppercase hover:bg-[#8b6f47] transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? "Creating Account..." : "Create Account"}
            </button>

            <p className="text-center text-[#8b8178] text-sm">
              Already have an account?{" "}
              <a href="/login" className="text-[#8b6f47] hover:underline">Sign in</a>
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
