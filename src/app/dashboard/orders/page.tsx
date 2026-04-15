"use client"

import { useState, useEffect } from "react"
import { Eye, Download, Plus, ClipboardList, Search, Clock } from "lucide-react"
import { formatPrice } from "@/lib/pricing"
import { supabase } from "@/lib/supabase"

export default function OrdersPage() {
  const [orders, setOrders] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [filterStatus, setFilterStatus] = useState("all")
  const [search, setSearch] = useState("")

  useEffect(() => {
    fetchOrders()
  }, [])

  const fetchOrders = async () => {
    try {
      setLoading(true)
      const { data, error } = await supabase
        .from('orders')
        .select('*, customers(*)')
        .order('created_at', { ascending: false })

      if (error) throw error

      if (data && data.length > 0) {
        setOrders(data.map((o: any) => ({
          id: o.id,
          orderNumber: o.order_number,
          customer: o.customers ? ((o.customers.first_name || '') + ' ' + (o.customers.last_name || '')).trim() || 'Walk-in' : 'Walk-in',
          amount: Number(o.total_amount),
          status: o.status,
          paymentStatus: o.payment_status,
          items: 0,
          date: new Date(o.created_at).toISOString().split('T')[0],
        })))
      } else {
        setOrders([])
      }
    } catch (error) {
      console.error("Failed to load orders", error)
    } finally {
      setLoading(false)
    }
  }

  const getStatusBadge = (status: string) => {
    const styles: Record<string, string> = {
      delivered: "bg-emerald-100 text-emerald-700",
      packed: "bg-blue-100 text-blue-700",
      pending: "bg-amber-100 text-amber-700",
      cancelled: "bg-red-100 text-red-700",
    }
    return styles[status] || "bg-gray-100 text-gray-700"
  }

  const getPaymentBadge = (status: string) => {
    const styles: Record<string, string> = {
      paid: "bg-emerald-100 text-emerald-700",
      pending: "bg-amber-100 text-amber-700",
      refunded: "bg-purple-100 text-purple-700",
    }
    return styles[status] || "bg-gray-100 text-gray-700"
  }

  const filteredOrders = orders
    .filter((o) => filterStatus === "all" || o.status === filterStatus)
    .filter((o) => o.customer.toLowerCase().includes(search.toLowerCase()) || o.orderNumber.toLowerCase().includes(search.toLowerCase()))

  const statusFilters = [
    { key: "all", label: "All Orders" },
    { key: "pending", label: "Pending" },
    { key: "packed", label: "Packed" },
    { key: "delivered", label: "Delivered" },
    { key: "cancelled", label: "Cancelled" },
  ]

  if (loading) {
    return <div className="flex items-center justify-center py-32"><div className="animate-spin w-10 h-10 border-4 border-[#8b6f47] border-t-transparent rounded-full" /></div>
  }

  return (
    <>
          <div className="flex justify-between items-center mb-6">
            <div>
              <h1 className="text-3xl font-serif font-light text-[#2c2c2c] tracking-wide">Orders</h1>
              <p className="text-[#8b8178] text-sm mt-1">{orders.length} orders total &middot; {orders.filter(o => o.status === "pending").length} pending</p>
            </div>
            <button className="btn-primary flex items-center gap-2">
              <Plus size={18} />
              New Order
            </button>
          </div>

          {/* Stats Row */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
            <div className="card-stat">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-blue-100 rounded-xl flex items-center justify-center"><ClipboardList size={20} className="text-blue-600" /></div>
                <div>
                  <p className="text-2xl font-black text-gray-900">{orders.length}</p>
                  <p className="text-xs text-gray-500">Total Orders</p>
                </div>
              </div>
            </div>
            <div className="card-stat">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-amber-100 rounded-xl flex items-center justify-center"><Clock size={20} className="text-amber-600" /></div>
                <div>
                  <p className="text-2xl font-black text-amber-600">{orders.filter(o => o.status === "pending").length}</p>
                  <p className="text-xs text-gray-500">Pending</p>
                </div>
              </div>
            </div>
            <div className="card-stat">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-emerald-100 rounded-xl flex items-center justify-center"><span className="text-lg">💰</span></div>
                <div>
                  <p className="text-2xl font-black text-emerald-600">{formatPrice(orders.reduce((s, o) => s + o.amount, 0))}</p>
                  <p className="text-xs text-gray-500">Total Revenue</p>
                </div>
              </div>
            </div>
            <div className="card-stat">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-orange-100 rounded-xl flex items-center justify-center"><span className="text-lg">🔔</span></div>
                <div>
                  <p className="text-2xl font-black text-orange-600">{formatPrice(orders.filter(o => o.paymentStatus === "pending").reduce((s, o) => s + o.amount, 0))}</p>
                  <p className="text-xs text-gray-500">Unpaid</p>
                </div>
              </div>
            </div>
          </div>

          {/* Filters + Search */}
          <div className="flex flex-col md:flex-row gap-4 mb-6">
            <div className="flex gap-2 flex-wrap flex-1">
              {statusFilters.map((f) => (
                <button
                  key={f.key}
                  onClick={() => setFilterStatus(f.key)}
                  className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all ${
                    filterStatus === f.key
                      ? "bg-[#2c2c2c] text-white shadow-lg"
                      : "bg-white text-[#5a4a3a] hover:bg-[#f0ebe3] border border-[#e8e2da]"
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
            <div className="relative">
              <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="Search orders..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-10 pr-4 py-2 bg-white border border-[#e8e2da] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#8b6f47] focus:border-transparent w-full md:w-64"
              />
            </div>
          </div>

          {/* Orders Table — desktop */}
          <div className="card overflow-hidden hidden md:block">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-100">
                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Order #</th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Customer</th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Items</th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Amount</th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Status</th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Payment</th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Date</th>
                    <th className="px-6 py-4 text-center text-xs font-semibold text-gray-500 uppercase tracking-wider">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {filteredOrders.map((order) => (
                    <tr key={order.id} className="hover:bg-gray-50/50 transition-colors">
                      <td className="px-6 py-4 font-bold text-[#8b6f47]">{order.orderNumber}</td>
                      <td className="px-6 py-4 font-semibold text-gray-900">{order.customer}</td>
                      <td className="px-6 py-4 text-gray-600">{order.items} items</td>
                      <td className="px-6 py-4 font-bold text-gray-900">{formatPrice(order.amount)}</td>
                      <td className="px-6 py-4">
                        <span className={`px-3 py-1 rounded-full text-xs font-semibold ${getStatusBadge(order.status)}`}>
                          {order.status.charAt(0).toUpperCase() + order.status.slice(1)}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`px-3 py-1 rounded-full text-xs font-semibold ${getPaymentBadge(order.paymentStatus)}`}>
                          {order.paymentStatus.charAt(0).toUpperCase() + order.paymentStatus.slice(1)}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-500">{order.date}</td>
                      <td className="px-6 py-4">
                        <div className="flex justify-center gap-2">
                          <button className="w-8 h-8 bg-blue-50 rounded-lg flex items-center justify-center text-blue-600 hover:bg-blue-100 transition-colors" title="View">
                            <Eye size={14} />
                          </button>
                          <button className="w-8 h-8 bg-emerald-50 rounded-lg flex items-center justify-center text-emerald-600 hover:bg-emerald-100 transition-colors" title="Invoice">
                            <Download size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

          {/* Orders Cards — mobile */}
          <div className="md:hidden space-y-3">
            {filteredOrders.map((order) => (
              <div key={order.id} className="card p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[#8b6f47]">{order.orderNumber}</span>
                  <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${getStatusBadge(order.status)}`}>
                    {order.status.charAt(0).toUpperCase() + order.status.slice(1)}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-sm text-gray-900">{order.customer}</span>
                  <span className="font-bold text-sm">{formatPrice(order.amount)}</span>
                </div>
                <div className="flex items-center justify-between text-xs text-gray-500">
                  <span>{order.items} items &middot; {order.date}</span>
                  <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${getPaymentBadge(order.paymentStatus)}`}>
                    {order.paymentStatus.charAt(0).toUpperCase() + order.paymentStatus.slice(1)}
                  </span>
                </div>
                <div className="flex gap-2 pt-1">
                  <button className="flex-1 py-2 bg-blue-50 rounded-lg text-blue-600 text-xs font-medium hover:bg-blue-100 transition-colors flex items-center justify-center gap-1">
                    <Eye size={12} /> View
                  </button>
                  <button className="flex-1 py-2 bg-emerald-50 rounded-lg text-emerald-600 text-xs font-medium hover:bg-emerald-100 transition-colors flex items-center justify-center gap-1">
                    <Download size={12} /> Invoice
                  </button>
                </div>
              </div>
            ))}
          </div>
          </div>
    </>
  )
}
