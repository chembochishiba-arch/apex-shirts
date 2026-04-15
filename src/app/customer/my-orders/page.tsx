"use client"

import { useState, useEffect } from "react"
import { CheckCircle, Truck, Clock, Box, ShoppingBag, ArrowRight, Loader2 } from "lucide-react"
import { formatPrice } from "@/lib/pricing"
import { supabase } from "@/lib/supabase"

interface OrderItem {
  name: string
  size: string
  quantity: number
  price: number
  image: string
}

interface Order {
  id: string
  orderNumber: string
  date: string
  status: string
  items: OrderItem[]
  total: number
  paymentMethod: string
  deliveryType: string
}

export default function MyOrders() {
  const [orders, setOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchOrders = async () => {
      try {
        const { data: ordersData, error } = await supabase
          .from('orders')
          .select('*, order_items(*, products(*))')
          .order('created_at', { ascending: false })
          .limit(20)

        if (error) throw error

        if (ordersData) {
          const typeImg: Record<string, string> = {
            round_neck: '/images/products/round_neck_white_shirt_on_hanger.png',
            golf: '/images/products/golf_blue_shirt.png',
            kids: '/images/products/round_neck_white_kids_shirt.png',
            cap: '/images/products/black_cap.png',
          }

          setOrders(ordersData.map((o: any) => ({
            id: o.id,
            orderNumber: o.order_number,
            date: new Date(o.created_at).toLocaleDateString('en-ZM', { year: 'numeric', month: 'short', day: 'numeric' }),
            status: o.status,
            paymentMethod: o.payment_method || 'cash',
            deliveryType: o.delivery_type || 'pickup',
            items: (o.order_items || []).map((i: any) => ({
              name: i.products?.name || 'Product',
              size: i.products?.size || '-',
              quantity: i.quantity,
              price: Number(i.subtotal),
              image: typeImg[i.products?.type] || typeImg.round_neck,
            })),
            total: Number(o.total_amount),
          })))
        }
      } catch (err) {
        console.error('Failed to fetch orders:', err)
      } finally {
        setLoading(false)
      }
    }

    fetchOrders()
  }, [])

  const getStatusConfig = (status: string) => {
    switch (status) {
      case "delivered":
        return { icon: <CheckCircle size={16} />, label: "Delivered", color: "bg-emerald-50 text-emerald-700 border-emerald-200" }
      case "shipped":
        return { icon: <Truck size={16} />, label: "Shipped", color: "bg-blue-50 text-blue-700 border-blue-200" }
      case "pending":
        return { icon: <Clock size={16} />, label: "Pending", color: "bg-amber-50 text-amber-700 border-amber-200" }
      default:
        return { icon: <Box size={16} />, label: "Processing", color: "bg-gray-50 text-gray-700 border-gray-200" }
    }
  }

  const navLinks = [
    { href: "/customer", label: "Home" },
    { href: "/customer/my-orders", label: "My Orders", active: true },
    { href: "/customer/account", label: "Account" },
  ]

  return (
    <div className="min-h-screen bg-white">
      {/* Navigation */}
      <nav className="bg-white border-b border-gray-100 sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-6 py-4 flex justify-between items-center">
          <a href="/" className="flex items-center gap-2.5">
            <img src="/images/apex-logo-main.png" alt="Apex T-Shirts" className="h-9 object-contain" style={{ mixBlendMode: 'multiply' }} />
            <span className="text-xl font-serif tracking-wider text-[#2c2c2c]">Apex Shirts</span>
          </a>
          <div className="flex items-center gap-1">
            {navLinks.map((link) => (
              <a key={link.href} href={link.href} className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${link.active ? "text-[#2c2c2c] font-semibold" : "text-[#8b8178] hover:text-[#2c2c2c]"}`}>
                {link.label}
              </a>
            ))}
            <a href="/" className="ml-3 px-4 py-2 rounded-lg text-sm font-medium text-gray-400 hover:text-red-500 transition-all">Logout</a>
          </div>
        </div>
      </nav>

      {/* Page Header */}
      <section className="bg-[#faf8f5] border-b border-[#e8e2da]">
        <div className="max-w-6xl mx-auto px-6 py-10">
          <p className="text-[#8b6f47] font-medium text-[11px] tracking-[0.2em] uppercase mb-2">Order History</p>
          <h1 className="text-3xl font-serif font-light text-[#2c2c2c]">My Orders</h1>
          {!loading && <p className="text-[#8b8178] mt-2 text-sm">{orders.length} order(s)</p>}
        </div>
      </section>

      {/* Main Content */}
      <div className="max-w-6xl mx-auto px-6 py-10">
        {loading ? (
          <div className="text-center py-20">
            <Loader2 size={32} className="text-[#8b6f47] animate-spin mx-auto mb-4" />
            <p className="text-[#8b8178]">Loading your orders...</p>
          </div>
        ) : orders.length === 0 ? (
          <div className="text-center py-20">
            <ShoppingBag size={48} className="text-[#e8e2da] mx-auto mb-4" />
            <h3 className="text-xl font-serif text-[#2c2c2c] mb-2">No orders yet</h3>
            <p className="text-[#8b8178] mb-6">Start shopping to see your orders here.</p>
            <a href="/" className="bg-[#2c2c2c] text-white px-8 py-3 text-[12px] tracking-[0.2em] uppercase hover:bg-[#8b6f47] transition-all inline-flex items-center gap-2">
              Browse Products <ArrowRight size={16} />
            </a>
          </div>
        ) : (
          <div className="space-y-6">
            {orders.map((order) => {
              const statusConfig = getStatusConfig(order.status)
              return (
                <div key={order.id} className="border border-[#e8e2da] rounded-2xl overflow-hidden">
                  {/* Order Header */}
                  <div className="bg-[#faf8f5] px-6 py-4 flex flex-col sm:flex-row justify-between sm:items-center gap-2 border-b border-[#e8e2da]">
                    <div className="flex items-center gap-4">
                      <div>
                        <p className="font-serif text-[#2c2c2c]">{order.orderNumber}</p>
                        <p className="text-sm text-[#8b8178]">{order.date}</p>
                      </div>
                    </div>
                    <span className={`px-3 py-1.5 rounded-lg text-xs font-semibold border flex items-center gap-1.5 w-fit ${statusConfig.color}`}>
                      {statusConfig.icon}
                      {statusConfig.label}
                    </span>
                  </div>

                  {/* Order Items */}
                  <div className="p-6">
                    <div className="space-y-4">
                      {order.items.map((item, idx) => (
                        <div key={idx} className="flex items-center gap-4">
                          <div className="w-16 h-16 bg-[#f5f0ea] rounded-xl flex items-center justify-center border border-[#e8e2da] flex-shrink-0 overflow-hidden">
                            <img src={item.image} alt={item.name} className="w-full h-full object-cover" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="font-medium text-[#2c2c2c]">{item.name}</p>
                            <p className="text-sm text-[#8b8178]">Size: {item.size} &middot; Qty: {item.quantity}</p>
                          </div>
                          <p className="font-semibold text-[#2c2c2c]">{formatPrice(item.price)}</p>
                        </div>
                      ))}
                    </div>

                    <div className="flex justify-between items-center mt-6 pt-4 border-t border-[#e8e2da]">
                      <span className="text-sm text-[#8b8178]">Order Total</span>
                      <span className="text-xl font-serif font-medium text-[#8b6f47]">{formatPrice(order.total)}</span>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* Footer */}
      <footer className="bg-[#2c2c2c] text-white mt-auto">
        <div className="max-w-6xl mx-auto px-6 py-10 flex flex-col sm:flex-row justify-between items-center gap-4">
          <p className="text-[#666] text-sm">&copy; 2026 Apex Shirts. All rights reserved.</p>
          <p className="text-[#666] text-sm">Need help? Call <a href="tel:0973903923" className="text-[#999] hover:text-white">0973903923</a></p>
        </div>
      </footer>
    </div>
  )
}
