"use client"

import { useState } from "react"
import { usePathname } from "next/navigation"
import {
  LayoutDashboard, ShoppingCart, Package, ClipboardList, BarChart3,
  LogOut, Menu, X, Users, Wallet, FileText,
} from "lucide-react"

const navItems = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { label: "POS System", href: "/dashboard/pos", icon: ShoppingCart },
  { label: "Inventory", href: "/dashboard/inventory", icon: Package },
  { label: "Orders", href: "/dashboard/orders", icon: ClipboardList },
  { label: "Reports", href: "/dashboard/reports", icon: BarChart3 },
  { label: "Finance", href: "/dashboard/finance", icon: Wallet },
  { label: "Business Reports", href: "/dashboard/business-reports", icon: FileText },
  { label: "Staff", href: "/dashboard/staff", icon: Users },
]

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const pathname = usePathname()

  const isActive = (href: string) => {
    if (href === "/dashboard") return pathname === "/dashboard"
    return pathname.startsWith(href)
  }

  return (
    <div className="min-h-screen bg-[#faf8f5]">
      <div className="flex">
        {/* Mobile header */}
        <div className="lg:hidden fixed top-0 left-0 right-0 z-40 bg-[#2c2c2c] text-white flex items-center justify-between px-4 py-3">
          <button onClick={() => setSidebarOpen(!sidebarOpen)} className="p-2">
            {sidebarOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
          <span className="text-sm font-serif tracking-wider">Apex Shirts</span>
          <div className="w-8" />
        </div>
        {sidebarOpen && (
          <div className="fixed inset-0 bg-black/50 z-40 lg:hidden" onClick={() => setSidebarOpen(false)} />
        )}

        {/* Sidebar */}
        <div
          className={`w-72 bg-[#2c2c2c] text-white p-6 min-h-screen fixed left-0 top-0 flex flex-col z-50 transition-transform lg:translate-x-0 ${
            sidebarOpen ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          <div className="flex items-center gap-3 mb-10">
            <div className="w-11 h-11 bg-white rounded-xl flex items-center justify-center overflow-hidden p-1">
              <img src="/images/apex-logo-main.png" alt="Apex T-Shirts" className="w-full h-full object-contain" />
            </div>
            <div>
              <h2 className="text-lg font-serif tracking-wider">Apex Shirts</h2>
              <p className="text-[10px] text-[#8b6f47] tracking-widest uppercase">Admin Panel</p>
            </div>
          </div>

          <nav className="space-y-1.5 flex-1 overflow-y-auto">
            {navItems.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setSidebarOpen(false)}
                className={isActive(item.href) ? "sidebar-link-active" : "sidebar-link"}
              >
                <item.icon size={20} />
                {item.label}
              </a>
            ))}
          </nav>

          <div className="pt-6 border-t border-white/10">
            <button
              onClick={async () => {
                await fetch("/api/auth/login", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ action: "logout" }),
                })
                window.location.href = "/staff-login"
              }}
              className="sidebar-link text-red-300 hover:text-red-200 hover:bg-red-500/10 w-full"
            >
              <LogOut size={20} />
              Logout
            </button>
          </div>
        </div>

        {/* Main Content */}
        <div className="lg:ml-72 flex-1 p-4 md:p-8 pt-16 lg:pt-8">{children}</div>
      </div>
    </div>
  )
}
