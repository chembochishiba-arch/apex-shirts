"use client"

import { useState, useEffect, useMemo } from "react"
import { useRouter } from "next/navigation"
import { ShoppingCart, Package, BarChart3, TrendingUp, AlertTriangle, Clock, Zap } from "lucide-react"
import { supabase } from "@/lib/supabase"
import { formatPrice } from "@/lib/pricing"

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

const PRODUCT_IMAGES: Record<string, string> = {
  round_neck: '/images/products/round_neck_white_shirt_on_hanger.png',
  golf_shirt: '/images/products/golf_blue_shirt.png',
  cap: '/images/products/black_cap.png',
  kids: '/images/products/round_neck_white_kids_shirt.png',
}

export default function DashboardPage() {
  const router = useRouter()

  const [stats, setStats] = useState([
    { label: "This Month", value: "K0", icon: TrendingUp, color: "from-emerald-500 to-teal-600", change: "loading..." },
    { label: "Orders", value: "0", icon: ShoppingCart, color: "from-blue-500 to-indigo-600", change: "this month" },
    { label: "Low Stock", value: "0", icon: AlertTriangle, color: "from-amber-500 to-orange-600", change: "items" },
    { label: "Pending", value: "K0", icon: Clock, color: "from-purple-500 to-pink-600", change: "0 orders" },
  ])

  const [recentOrders, setRecentOrders] = useState<any[]>([])
  const [monthlyRevenue, setMonthlyRevenue] = useState<{ month: string; revenue: number }[]>([])
  const [topProducts, setTopProducts] = useState<{ name: string; category: string; revenue: number; quantity: number; image: string }[]>([])

  useEffect(() => {
    const getTimeAgo = (dateStr: string) => {
      const diff = Date.now() - new Date(dateStr).getTime()
      const hours = Math.floor(diff / 3600000)
      if (hours < 1) return 'Just now'
      if (hours < 24) return hours + 'h ago'
      return Math.floor(hours / 24) + 'd ago'
    }

    const fetchDashboardData = async () => {
      try {
        // Current month range
        const now = new Date()
        const currentMonth = now.toISOString().substring(0, 7)
        const monthStart = currentMonth + '-01T00:00:00'
        const monthEnd = currentMonth + '-31T23:59:59'

        // Previous month
        const prevDate = new Date(now.getFullYear(), now.getMonth() - 1, 1)
        const prevMonth = prevDate.toISOString().substring(0, 7)
        const prevStart = prevMonth + '-01T00:00:00'
        const prevEnd = prevMonth + '-31T23:59:59'

        // Current month orders
        const { data: monthOrders } = await supabase
          .from('orders')
          .select('total_amount, status, payment_status')
          .gte('created_at', monthStart)
          .lte('created_at', monthEnd)
          .neq('status', 'cancelled')

        const totalSales = monthOrders?.reduce((s: number, o: any) => s + Number(o.total_amount), 0) || 0
        const orderCount = monthOrders?.length || 0
        const pendingAmount = monthOrders?.filter((o: any) => o.payment_status === 'pending').reduce((s: number, o: any) => s + Number(o.total_amount), 0) || 0
        const pendingCount = monthOrders?.filter((o: any) => o.status === 'pending').length || 0

        // Previous month revenue for comparison
        const { data: prevOrders } = await supabase
          .from('orders')
          .select('total_amount')
          .gte('created_at', prevStart)
          .lte('created_at', prevEnd)
          .neq('status', 'cancelled')

        const prevSales = prevOrders?.reduce((s: number, o: any) => s + Number(o.total_amount), 0) || 0
        const growthPct = prevSales > 0 ? ((totalSales - prevSales) / prevSales * 100) : 0

        const { data: lowStock } = await supabase
          .from('inventory_batches')
          .select('quantity')
          .lt('quantity', 20)

        setStats([
          { label: "This Month", value: formatPrice(totalSales), icon: TrendingUp, color: "from-emerald-500 to-teal-600", change: prevSales > 0 ? (growthPct >= 0 ? '+' : '') + growthPct.toFixed(1) + '% vs last month' : orderCount + ' orders' },
          { label: "Orders", value: String(orderCount), icon: ShoppingCart, color: "from-blue-500 to-indigo-600", change: "this month" },
          { label: "Low Stock", value: String(lowStock?.length || 0), icon: AlertTriangle, color: "from-amber-500 to-orange-600", change: "items" },
          { label: "Pending", value: formatPrice(pendingAmount), icon: Clock, color: "from-purple-500 to-pink-600", change: pendingCount + ' order(s)' },
        ])

        // Recent orders
        const { data: recent } = await supabase
          .from('orders')
          .select('*, customers(*)')
          .order('created_at', { ascending: false })
          .limit(5)

        if (recent) {
          setRecentOrders(recent.map((o: any) => ({
            id: o.order_number,
            customer: o.customers ? ((o.customers.first_name || '') + ' ' + (o.customers.last_name || '')).trim() || 'Walk-in' : 'Walk-in',
            amount: formatPrice(Number(o.total_amount)),
            status: o.status.charAt(0).toUpperCase() + o.status.slice(1),
            time: getTimeAgo(o.created_at),
          })))
        }

        // Monthly revenue trend (all time)
        const { data: allOrders } = await supabase
          .from('orders')
          .select('total_amount, created_at')
          .neq('status', 'cancelled')

        if (allOrders) {
          const byMonth: Record<string, number> = {}
          allOrders.forEach((o: any) => {
            const m = o.created_at.substring(0, 7)
            byMonth[m] = (byMonth[m] || 0) + Number(o.total_amount)
          })
          setMonthlyRevenue(
            Object.entries(byMonth)
              .sort(([a], [b]) => a.localeCompare(b))
              .map(([month, revenue]) => ({ month, revenue }))
          )
        }

        // Top selling products (all time)
        const { data: productItems } = await supabase
          .from('order_items')
          .select('quantity, subtotal, products!inner(name, category, image_url)')

        if (productItems) {
          const prodMap: Record<string, { name: string; category: string; revenue: number; quantity: number; image: string }> = {}
          productItems.forEach((i: any) => {
            const name = i.products.name
            if (!prodMap[name]) {
              prodMap[name] = {
                name, category: i.products.category,
                revenue: 0, quantity: 0,
                image: PRODUCT_IMAGES[i.products.category] || '/images/products/round_neck_white_shirt_on_hanger.png'
              }
            }
            prodMap[name].revenue += Number(i.subtotal)
            prodMap[name].quantity += Number(i.quantity)
          })
          setTopProducts(Object.values(prodMap).sort((a, b) => b.revenue - a.revenue).slice(0, 5))
        }
      } catch (err) {
        console.error('Failed to fetch dashboard data:', err)
      }
    }

    fetchDashboardData()
  }, [])

  const maxMonthlyRevenue = useMemo(() => Math.max(...monthlyRevenue.map(m => m.revenue), 1), [monthlyRevenue])
  const totalProductRevenue = useMemo(() => topProducts.reduce((s, p) => s + p.revenue, 0), [topProducts])

  return (
    <>
          {/* Header */}
          <div className="mb-8 animate-in">
            <h1 className="text-3xl font-serif font-light text-[#2c2c2c] tracking-wide">
              Good {new Date().getHours() < 12 ? "Morning" : new Date().getHours() < 17 ? "Afternoon" : "Evening"}
            </h1>
            <p className="text-[#8b8178] mt-1">Here&apos;s what&apos;s happening at Apex Shirts</p>
          </div>

          {/* Stats Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5 mb-8">
            {stats.map((stat, i) => (
              <div key={i} className="card-stat group cursor-pointer" style={{ animationDelay: `${i * 100}ms` }}>
                <div className="flex items-start justify-between mb-4">
                  <div className={`w-12 h-12 bg-gradient-to-br ${stat.color} rounded-2xl flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform`}>
                    <stat.icon size={22} className="text-white" />
                  </div>
                  <span className="text-xs font-semibold text-emerald-600 bg-emerald-50 px-2 py-1 rounded-full">{stat.change}</span>
                </div>
                <p className="text-3xl font-black text-gray-900">{stat.value}</p>
                <p className="text-sm text-gray-500 mt-1">{stat.label}</p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Recent Orders */}
            <div className="lg:col-span-2 card">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-lg font-bold text-gray-900">Recent Orders</h2>
                <a href="/dashboard/orders" className="text-sm text-[#8b6f47] hover:underline font-medium">View all →</a>
              </div>
              <div className="space-y-3">
                {recentOrders.map((order) => (
                  <div key={order.id} className="flex items-center justify-between p-4 bg-gray-50 rounded-xl hover:bg-gray-100 transition-colors">
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 bg-[#8b6f47]/10 rounded-full flex items-center justify-center">
                        <Package size={18} className="text-[#8b6f47]" />
                      </div>
                      <div>
                        <p className="font-semibold text-sm">{order.customer}</p>
                        <p className="text-xs text-gray-500">{order.id} · {order.time}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-sm">{order.amount}</p>
                      <span className={`text-xs font-medium ${order.status === "Delivered" ? "text-emerald-600" : order.status === "Packed" ? "text-blue-600" : "text-amber-600"}`}>
                        {order.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Quick Actions */}
            <div className="card">
              <h2 className="text-lg font-bold text-gray-900 mb-6">Quick Actions</h2>
              <div className="space-y-3">
                <button onClick={() => router.push("/dashboard/pos")} className="w-full p-4 bg-[#f0ebe3] border border-[#e8e2da] rounded-xl text-left hover:shadow-md transition-all group">
                  <div className="flex items-center gap-3">
                    <Zap size={20} className="text-[#8b6f47] group-hover:scale-110 transition-transform" />
                    <div>
                      <p className="font-semibold text-sm">New Sale</p>
                      <p className="text-xs text-[#8b8178]">Open POS terminal</p>
                    </div>
                  </div>
                </button>
                <button onClick={() => router.push("/dashboard/inventory")} className="w-full p-4 bg-[#f0ebe3] border border-[#e8e2da] rounded-xl text-left hover:shadow-md transition-all group">
                  <div className="flex items-center gap-3">
                    <Package size={20} className="text-[#8b6f47] group-hover:scale-110 transition-transform" />
                    <div>
                      <p className="font-semibold text-sm">Add Stock</p>
                      <p className="text-xs text-[#8b8178]">Update inventory</p>
                    </div>
                  </div>
                </button>
                <button onClick={() => router.push("/dashboard/reports")} className="w-full p-4 bg-[#f0ebe3] border border-[#e8e2da] rounded-xl text-left hover:shadow-md transition-all group">
                  <div className="flex items-center gap-3">
                    <BarChart3 size={20} className="text-[#8b6f47] group-hover:scale-110 transition-transform" />
                    <div>
                      <p className="font-semibold text-sm">View Reports</p>
                      <p className="text-xs text-[#8b8178]">Sales analytics</p>
                    </div>
                  </div>
                </button>
              </div>

              {/* Outlets */}
              <h3 className="text-sm font-bold text-gray-900 mt-8 mb-3">Outlets</h3>
              <div className="space-y-2">
                <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                  <div className="w-2.5 h-2.5 bg-emerald-500 rounded-full animate-pulse" />
                  <div>
                    <p className="text-sm font-medium">Cairo Road</p>
                    <p className="text-xs text-gray-500">Online</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                  <div className="w-2.5 h-2.5 bg-emerald-500 rounded-full animate-pulse" />
                  <div>
                    <p className="text-sm font-medium">Katondo Street</p>
                    <p className="text-xs text-gray-500">Online</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Monthly Revenue Chart + Top Products */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-6">
            {/* Monthly Revenue Trend */}
            <div className="lg:col-span-2 card">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-bold text-gray-900">Monthly Revenue</h2>
                <a href="/dashboard/reports" className="text-sm text-[#8b6f47] hover:underline font-medium">Full report →</a>
              </div>
              {monthlyRevenue.length === 0 ? (
                <p className="text-gray-400 text-sm py-8 text-center">No revenue data yet</p>
              ) : (
                <div className="flex items-end gap-1.5 h-36">
                  {monthlyRevenue.map((m) => {
                    const height = maxMonthlyRevenue > 0 ? (m.revenue / maxMonthlyRevenue * 100) : 0
                    const monthIdx = parseInt(m.month.split('-')[1]) - 1
                    return (
                      <div key={m.month} className="flex-1 flex flex-col items-center gap-0.5 group">
                        <span className="text-[9px] font-bold text-gray-500 opacity-0 group-hover:opacity-100 transition-opacity">
                          {formatPrice(m.revenue)}
                        </span>
                        <div
                          className="w-full rounded-t-lg bg-[#8b6f47]/70 hover:bg-[#8b6f47] transition-colors cursor-default"
                          style={{ height: `${Math.max(height, 3)}%` }}
                          title={`${MONTH_NAMES[monthIdx]}: ${formatPrice(m.revenue)}`}
                        />
                        <span className="text-[9px] text-gray-400 font-medium">{MONTH_NAMES[monthIdx]}</span>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>

            {/* Top Products */}
            <div className="card">
              <h2 className="text-lg font-bold text-gray-900 mb-4">Top Products</h2>
              <div className="space-y-3">
                {topProducts.map((product, idx) => {
                  const pct = totalProductRevenue > 0 ? (product.revenue / totalProductRevenue * 100) : 0
                  return (
                    <div key={idx} className="flex items-center gap-3">
                      <div className="w-9 h-9 bg-[#f0ebe3] rounded-xl flex items-center justify-center overflow-hidden p-1 flex-shrink-0">
                        <img src={product.image} alt={product.name} className="w-full h-full object-contain" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-xs text-gray-900 truncate">{product.name}</p>
                        <div className="flex items-center gap-2 mt-0.5">
                          <div className="flex-1 bg-gray-100 rounded-full h-1.5">
                            <div className="h-1.5 rounded-full bg-[#8b6f47] transition-all" style={{ width: `${pct}%` }} />
                          </div>
                          <span className="text-[10px] text-gray-500 font-bold">{formatPrice(product.revenue)}</span>
                        </div>
                      </div>
                    </div>
                  )
                })}
                {topProducts.length === 0 && <p className="text-gray-400 text-sm py-4 text-center">No product data</p>}
              </div>
            </div>
          </div>
    </>
  )
}
