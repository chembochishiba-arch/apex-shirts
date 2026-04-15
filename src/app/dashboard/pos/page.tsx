"use client"

import { useState, useEffect } from "react"
import { ShoppingCart, Trash2, Plus, Minus, DollarSign, Banknote, Smartphone, CheckCircle, AlertCircle, Loader2 } from "lucide-react"
import { formatPrice } from "@/lib/pricing"
import { supabase } from "@/lib/supabase"

interface CartItem {
  id: string
  name: string
  color: string
  size: string
  price: number
  quantity: number
  image: string
}

export default function POSPage() {
  const [products, setProducts] = useState<any[]>([])
  const [cart, setCart] = useState<CartItem[]>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('apex-pos-cart')
      return saved ? JSON.parse(saved) : []
    }
    return []
  })
  const [paymentMethod, setPaymentMethod] = useState<"cash" | "mobile_money">("cash")
  const [loading, setLoading] = useState(true)
  const [showCheckout, setShowCheckout] = useState(false)
  const [checkoutState, setCheckoutState] = useState<'idle' | 'processing' | 'success' | 'error'>('idle')
  const [lastOrder, setLastOrder] = useState<{ order_number: string; total: number } | null>(null)
  const [checkoutError, setCheckoutError] = useState('')

  // Persist cart to localStorage
  useEffect(() => {
    localStorage.setItem('apex-pos-cart', JSON.stringify(cart))
  }, [cart])

  useEffect(() => {
    fetchProducts()
  }, [])

  const fetchProducts = async () => {
    try {
      setLoading(true)
      const { data, error } = await supabase
        .from('products')
        .select('*')
        .order('name, size')

      if (error) throw error

      const getProductImage = (p: any) => {
        const c = (p.color || 'white').toLowerCase().replace(/\s+/g, '_')
        if (p.type === 'round_neck') {
          if (c === 'turquoise') return '/images/products/round_neck_torquise_blue_shirt_on_hanger.png'
          return `/images/products/round_neck_${c}_shirt_on_hanger.png`
        }
        if (p.type === 'kids') {
          if (c === 'turquoise') return '/images/products/round_neck_turquoise_blue_kids_shirt.png'
          return `/images/products/round_neck_${c}_kids_shirt.png`
        }
        if (p.type === 'golf') {
          if (c === 'turquoise') return '/images/products/golf_turquoise_blue_shirt.png'
          return `/images/products/golf_${c}_shirt.png`
        }
        if (p.type === 'cap') {
          if (c === 'turquoise') return '/images/products/turquoise_blue_cap.png'
          return `/images/products/${c}_cap.png`
        }
        return '/images/products/round_neck_white_shirt_on_hanger.png'
      }

      if (data && data.length > 0) {
        // Fetch stock levels
        const { data: batches } = await supabase
          .from('inventory_batches')
          .select('product_id, quantity')
          .eq('outlet_id', '11111111-1111-1111-1111-111111111111')
          .gt('quantity', 0)

        const stockMap: Record<string, number> = {}
        batches?.forEach((b: any) => {
          stockMap[b.product_id] = (stockMap[b.product_id] || 0) + b.quantity
        })

        setProducts(data.map((p: any) => ({
          id: p.id,
          name: p.name,
          color: p.color,
          size: p.size,
          price: Number(p.retail_price),
          image: getProductImage(p),
          stock: stockMap[p.id] || 0,
        })))
      } else {
        setProducts([
          { id: "1", name: "Round Neck", color: "White", size: "M", price: 75, image: "/images/products/round_neck_white_shirt_on_hanger.png", stock: 100 },
          { id: "2", name: "Golf Shirt", color: "Blue", size: "L", price: 150, image: "/images/products/golf_blue_shirt.png", stock: 100 },
          { id: "3", name: "Cap", color: "Black", size: "One Size", price: 30, image: "/images/products/black_cap.png", stock: 100 },
        ])
      }
    } catch (error) {
      console.error("Failed to load products", error)
    } finally {
      setLoading(false)
    }
  }

  const addToCart = (product: any) => {
    const existingItem = cart.find((item) => item.id === product.id)
    if (existingItem) {
      updateQuantity(product.id, existingItem.quantity + 1)
    } else {
      setCart([...cart, { ...product, quantity: 1 }])
    }
  }

  const updateQuantity = (productId: string, quantity: number) => {
    if (quantity <= 0) { removeFromCart(productId); return }
    setCart(cart.map((item) => item.id === productId ? { ...item, quantity } : item))
  }

  const removeFromCart = (productId: string) => {
    setCart(cart.filter((item) => item.id !== productId))
  }

  const total = cart.reduce((sum, item) => sum + item.price * item.quantity, 0)

  const handleCheckout = async () => {
    setCheckoutState('processing')
    setCheckoutError('')

    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          order_type: 'pos',
          payment_method: paymentMethod,
          items: cart.map(item => ({
            product_id: item.id,
            quantity: item.quantity,
            unit_price: item.price,
          })),
        }),
      })

      const data = await res.json()

      if (!res.ok) throw new Error(data.error || 'Failed to place order')

      setCheckoutState('success')
      setLastOrder({ order_number: data.order.order_number, total })
      setCart([])
      localStorage.removeItem('apex-pos-cart')

      // Refresh product stock display
      fetchProducts()
    } catch (err: any) {
      setCheckoutState('error')
      setCheckoutError(err.message || 'Something went wrong')
    }
  }

  const resetCheckout = () => {
    setShowCheckout(false)
    setCheckoutState('idle')
    setLastOrder(null)
    setCheckoutError('')
  }

  if (loading) {
  return <div className="flex items-center justify-center py-32"><div className="animate-spin w-10 h-10 border-4 border-[#8b6f47] border-t-transparent rounded-full" /></div>
  }

  return (
    <>
          <div className="mb-6">
            <h1 className="text-3xl font-serif font-light text-[#2c2c2c] tracking-wide">Point of Sale</h1>
            <p className="text-[#8b8178] text-sm mt-1">Cairo Road Outlet · {new Date().toLocaleDateString()}</p>
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
            {/* Product Grid */}
            <div className="xl:col-span-2">
              <div className="card">
                <h2 className="text-lg font-bold mb-4">Select Products</h2>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  {products.map((product) => (
                    <button key={product.id} onClick={() => addToCart(product)} className="text-left p-4 border-2 border-[#e8e2da] rounded-2xl hover:border-[#8b6f47] hover:shadow-lg transition-all duration-200 group">
                      <div className="w-12 h-12 mb-2 group-hover:scale-110 transition-transform bg-[#f0ebe3] rounded-xl flex items-center justify-center overflow-hidden p-1.5"><img src={product.image} alt={product.name} className="w-full h-full object-contain" /></div>
                      <p className="font-bold text-sm text-gray-900">{product.name}</p>
                      <p className="text-xs text-gray-500">{product.color} Â· {product.size}</p>
                      <div className="flex items-center justify-between mt-2">
                        <span className="text-lg font-black text-[#8b6f47]">{formatPrice(product.price)}</span>
                        <span className="text-[10px] text-gray-400">{product.stock} left</span>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Cart */}
            <div>
              <div className="card sticky top-6">
                <div className="flex items-center gap-2 mb-4">
                  <div className="w-8 h-8 bg-[#8b6f47]/10 rounded-lg flex items-center justify-center">
                    <ShoppingCart size={18} className="text-[#8b6f47]" />
                  </div>
                  <h2 className="text-lg font-bold">Cart</h2>
                  {cart.length > 0 && (
                    <span className="ml-auto bg-[#8b6f47] text-white text-xs font-bold w-6 h-6 rounded-full flex items-center justify-center">{cart.length}</span>
                  )}
                </div>

                {cart.length === 0 ? (
                  <div className="text-center py-10">
                    <ShoppingCart size={48} className="mx-auto mb-3 text-gray-300" />
                    <p className="text-gray-400 text-sm">Add products to begin</p>
                  </div>
                ) : (
                  <>
                    <div className="space-y-3 max-h-[400px] overflow-y-auto mb-4">
                      {cart.map((item) => (
                        <div key={item.id} className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl">
                          <div className="w-10 h-10 bg-[#f0ebe3] rounded-lg flex items-center justify-center overflow-hidden p-1 flex-shrink-0"><img src={item.image} alt={item.name} className="w-full h-full object-contain" /></div>
                          <div className="flex-1 min-w-0">
                            <p className="font-semibold text-sm truncate">{item.name}</p>
                            <p className="text-xs text-gray-500">{formatPrice(item.price)} each</p>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <button onClick={() => updateQuantity(item.id, item.quantity - 1)} className="w-7 h-7 bg-white border rounded-lg flex items-center justify-center hover:bg-gray-100 text-gray-600">
                              <Minus size={12} />
                            </button>
                            <span className="w-8 text-center text-sm font-bold">{item.quantity}</span>
                            <button onClick={() => updateQuantity(item.id, item.quantity + 1)} className="w-7 h-7 bg-white border rounded-lg flex items-center justify-center hover:bg-gray-100 text-gray-600">
                              <Plus size={12} />
                            </button>
                          </div>
                          <p className="text-sm font-bold w-16 text-right">{formatPrice(item.price * item.quantity)}</p>
                          <button onClick={() => removeFromCart(item.id)} className="text-red-400 hover:text-red-600">
                            <Trash2 size={14} />
                          </button>
                        </div>
                      ))}
                    </div>

                    {/* Totals */}
                    <div className="border-t pt-4 mb-4">
                      <div className="flex justify-between items-center">
                        <span className="text-gray-600">Total</span>
                        <span className="text-2xl font-black text-[#8b6f47]">{formatPrice(total)}</span>
                      </div>
                    </div>

                    {/* Payment Method */}
                    <div className="grid grid-cols-2 gap-2 mb-4">
                      <button onClick={() => setPaymentMethod("cash")} className={`flex items-center justify-center gap-2 p-3 rounded-xl border-2 transition-all ${paymentMethod === "cash" ? "border-emerald-500 bg-emerald-50 text-emerald-700" : "border-gray-200 text-gray-500"}`}>
                        <Banknote size={18} />
                        <span className="text-sm font-semibold">Cash</span>
                      </button>
                      <button onClick={() => setPaymentMethod("mobile_money")} className={`flex items-center justify-center gap-2 p-3 rounded-xl border-2 transition-all ${paymentMethod === "mobile_money" ? "border-blue-500 bg-blue-50 text-blue-700" : "border-gray-200 text-gray-500"}`}>
                        <Smartphone size={18} />
                        <span className="text-sm font-semibold">Mobile</span>
                      </button>
                    </div>

                    <button onClick={() => setShowCheckout(true)} className="w-full py-3.5 bg-[#2c2c2c] text-white rounded-xl font-bold hover:bg-[#8b6f47] transition-all">
                      Checkout Â· {formatPrice(total)}
                    </button>
                    <button onClick={() => setCart([])} className="w-full mt-2 py-2 text-gray-400 hover:text-red-500 text-sm transition-colors">
                      Clear cart
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Checkout Modal */}
          {showCheckout && (
            <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
              <div className="bg-white rounded-3xl p-8 max-w-md w-full animate-in shadow-2xl">

                {/* Success State */}
                {checkoutState === 'success' && lastOrder ? (
                  <div className="text-center">
                    <div className="w-20 h-20 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-4">
                      <CheckCircle size={40} className="text-emerald-600" />
                    </div>
                    <h2 className="text-2xl font-black mb-2">Sale Complete!</h2>
                    <p className="text-gray-500 mb-1">Order #{lastOrder.order_number}</p>
                    <p className="text-3xl font-black text-[#8b6f47] mb-6">{formatPrice(lastOrder.total)}</p>
                    <button onClick={resetCheckout} className="w-full py-3.5 bg-[#2c2c2c] text-white rounded-xl font-bold hover:bg-[#8b6f47] transition-all">
                      New Sale
                    </button>
                  </div>
                ) : checkoutState === 'error' ? (
                  /* Error State */
                  <div className="text-center">
                    <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                      <AlertCircle size={40} className="text-red-600" />
                    </div>
                    <h2 className="text-2xl font-black mb-2">Sale Failed</h2>
                    <p className="text-red-500 mb-6">{checkoutError}</p>
                    <div className="flex gap-3">
                      <button onClick={resetCheckout} className="flex-1 py-3 border-2 border-gray-200 rounded-xl hover:bg-gray-50 font-semibold transition-all">Cancel</button>
                      <button onClick={handleCheckout} className="flex-1 py-3 bg-gradient-to-r from-emerald-500 to-teal-600 text-white rounded-xl font-bold hover:shadow-lg transition-all">Retry</button>
                    </div>
                  </div>
                ) : (
                  /* Confirm / Processing State */
                  <>
                    <div className="text-center mb-6">
                      <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-3">
                        {checkoutState === 'processing' ? (
                          <Loader2 size={28} className="text-emerald-600 animate-spin" />
                        ) : (
                          <DollarSign size={28} className="text-emerald-600" />
                        )}
                      </div>
                      <h2 className="text-2xl font-black">{checkoutState === 'processing' ? 'Processing...' : 'Confirm Sale'}</h2>
                    </div>
                    <div className="space-y-3 mb-6 bg-gray-50 rounded-xl p-4">
                      <div className="flex justify-between"><span className="text-gray-500">Items</span><span className="font-bold">{cart.reduce((s, i) => s + i.quantity, 0)}</span></div>
                      <div className="flex justify-between"><span className="text-gray-500">Payment</span><span className="font-bold">{paymentMethod === "cash" ? "Cash" : "Mobile Money"}</span></div>
                      <div className="flex justify-between border-t pt-3"><span className="text-gray-700 font-semibold">Total</span><span className="text-2xl font-black text-[#8b6f47]">{formatPrice(total)}</span></div>
                    </div>
                    <div className="flex gap-3">
                      <button onClick={resetCheckout} disabled={checkoutState === 'processing'} className="flex-1 py-3 border-2 border-gray-200 rounded-xl hover:bg-gray-50 font-semibold transition-all disabled:opacity-50">Cancel</button>
                      <button onClick={handleCheckout} disabled={checkoutState === 'processing'} className="flex-1 py-3 bg-gradient-to-r from-emerald-500 to-teal-600 text-white rounded-xl font-bold hover:shadow-lg transition-all disabled:opacity-50">
                        {checkoutState === 'processing' ? 'Processing...' : 'Complete'}
                      </button>
                    </div>
                  </>
                )}

              </div>
            </div>
          )}
    </>
  )
}
