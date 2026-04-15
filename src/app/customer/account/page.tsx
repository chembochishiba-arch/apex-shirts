"use client"

import { User, Mail, Phone, LogOut, ShoppingBag, Calendar, CreditCard, ArrowRight } from "lucide-react"

export default function CustomerAccount() {
  const customer = {
    firstName: "John",
    lastName: "Doe",
    email: "john@example.com",
    phone: "+260973903923",
    joinDate: "March 2026",
    orders: 2,
    spent: 390,
  }

  const navLinks = [
    { href: "/customer", label: "Home" },
    { href: "/customer/my-orders", label: "My Orders" },
    { href: "/customer/account", label: "Account", active: true },
  ]

  return (
    <div className="min-h-screen bg-white flex flex-col">
      {/* Navigation */}
      <nav className="bg-white border-b border-gray-100 sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-6 py-4 flex justify-between items-center">
          <a href="/" className="flex items-center gap-2.5">
            <div className="w-9 h-9 bg-[#1a1a2e] rounded-lg flex items-center justify-center">
              <span className="text-white text-xs font-black">AX</span>
            </div>
            <span className="text-xl font-bold text-[#1a1a2e]">Apex Shirts</span>
          </a>
          <div className="flex items-center gap-1">
            {navLinks.map((link) => (
              <a key={link.href} href={link.href} className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${link.active ? "text-[#1a1a2e] font-semibold" : "text-gray-500 hover:text-[#1a1a2e]"}`}>
                {link.label}
              </a>
            ))}
            <a href="/" className="ml-3 px-4 py-2 rounded-lg text-sm font-medium text-gray-400 hover:text-red-500 transition-all">Logout</a>
          </div>
        </div>
      </nav>

      {/* Page Header */}
      <section className="bg-gray-50 border-b border-gray-100">
        <div className="max-w-6xl mx-auto px-6 py-10">
          <div className="flex items-center gap-5">
            <div className="w-16 h-16 bg-[#1a1a2e] rounded-2xl flex items-center justify-center text-white text-xl font-black">
              {customer.firstName[0]}{customer.lastName[0]}
            </div>
            <div>
              <h1 className="text-3xl font-black text-[#1a1a2e]">{customer.firstName} {customer.lastName}</h1>
              <p className="text-gray-500 mt-1">Member since {customer.joinDate}</p>
            </div>
          </div>
        </div>
      </section>

      {/* Main Content */}
      <div className="max-w-6xl mx-auto px-6 py-10 flex-1">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Column - Profile */}
          <div className="lg:col-span-2">
            <div className="border border-gray-100 rounded-2xl p-8">
              <h2 className="text-lg font-bold text-[#1a1a2e] mb-6">Profile Information</h2>

              <div className="space-y-5">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-400 mb-2">First Name</label>
                    <div className="flex items-center gap-3 px-4 py-3.5 bg-gray-50 border border-gray-100 rounded-xl">
                      <User size={16} className="text-gray-300" />
                      <span className="text-[#1a1a2e] font-medium">{customer.firstName}</span>
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-400 mb-2">Last Name</label>
                    <div className="flex items-center gap-3 px-4 py-3.5 bg-gray-50 border border-gray-100 rounded-xl">
                      <User size={16} className="text-gray-300" />
                      <span className="text-[#1a1a2e] font-medium">{customer.lastName}</span>
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-400 mb-2">Email Address</label>
                  <div className="flex items-center gap-3 px-4 py-3.5 bg-gray-50 border border-gray-100 rounded-xl">
                    <Mail size={16} className="text-gray-300" />
                    <span className="text-[#1a1a2e] font-medium">{customer.email}</span>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-400 mb-2">Phone Number</label>
                  <div className="flex items-center gap-3 px-4 py-3.5 bg-gray-50 border border-gray-100 rounded-xl">
                    <Phone size={16} className="text-gray-300" />
                    <span className="text-[#1a1a2e] font-medium">{customer.phone}</span>
                  </div>
                </div>

                <button className="w-full bg-[#1a1a2e] text-white py-3.5 rounded-xl font-semibold hover:bg-gray-800 transition-all mt-2">
                  Edit Profile
                </button>
              </div>
            </div>
          </div>

          {/* Right Column - Stats & Actions */}
          <div className="space-y-4">
            <div className="border border-gray-100 rounded-2xl p-6">
              <div className="flex items-center gap-4 mb-4">
                <div className="w-10 h-10 bg-blue-50 rounded-xl flex items-center justify-center">
                  <ShoppingBag size={18} className="text-blue-600" />
                </div>
                <div>
                  <p className="text-2xl font-black text-[#1a1a2e]">{customer.orders}</p>
                  <p className="text-xs text-gray-400">Total Orders</p>
                </div>
              </div>
              <a href="/customer/my-orders" className="text-sm text-apex-highlight font-semibold hover:underline inline-flex items-center gap-1">
                View orders <ArrowRight size={14} />
              </a>
            </div>

            <div className="border border-gray-100 rounded-2xl p-6">
              <div className="flex items-center gap-4 mb-4">
                <div className="w-10 h-10 bg-emerald-50 rounded-xl flex items-center justify-center">
                  <CreditCard size={18} className="text-emerald-600" />
                </div>
                <div>
                  <p className="text-2xl font-black text-[#1a1a2e]">K{customer.spent}</p>
                  <p className="text-xs text-gray-400">Total Spent</p>
                </div>
              </div>
            </div>

            <div className="border border-gray-100 rounded-2xl p-6">
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 bg-amber-50 rounded-xl flex items-center justify-center">
                  <Calendar size={18} className="text-amber-600" />
                </div>
                <div>
                  <p className="text-lg font-bold text-[#1a1a2e]">{customer.joinDate}</p>
                  <p className="text-xs text-gray-400">Member Since</p>
                </div>
              </div>
            </div>

            <a href="/" className="flex items-center justify-center gap-2 w-full py-3 border border-gray-200 rounded-xl text-gray-500 font-medium text-sm hover:border-red-200 hover:text-red-500 transition-all">
              <LogOut size={16} />
              Sign Out
            </a>
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className="bg-[#1a1a2e] text-white mt-auto">
        <div className="max-w-6xl mx-auto px-6 py-10 flex flex-col sm:flex-row justify-between items-center gap-4">
          <p className="text-gray-500 text-sm">&copy; 2026 Apex Shirts. All rights reserved.</p>
          <p className="text-gray-500 text-sm">Need help? Call <a href="tel:0973903923" className="text-gray-300 hover:text-white">0973903923</a></p>
        </div>
      </footer>
    </div>
  )
}
