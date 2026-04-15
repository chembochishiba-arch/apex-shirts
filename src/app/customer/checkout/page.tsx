"use client"

import { useState, useEffect } from "react"
import { ArrowLeft, MapPin, Truck, Store, Banknote, Smartphone, CheckCircle, Loader2, AlertCircle, Trash2, AlertTriangle } from "lucide-react"
import { formatPrice } from "@/lib/pricing"
import { supabase } from "@/lib/supabase"

interface CartItem {
  id: string
  name: string
  color: string
  price: number
  image: string
  type: string
  size: string
  quantity: number
}

const DEFAULT_OUTLET_ID = '11111111-1111-1111-1111-111111111111'

export default function CheckoutPage() {
  const [cart, setCart] = useState<CartItem[]>([])
  const [stockLevels, setStockLevels] = useState<Record<string, number>>({})
  const [stockLoaded, setStockLoaded] = useState(false)
  const [step, setStep] = useState<'details' | 'processing' | 'success' | 'error'>('details')
  const [orderResult, setOrderResult] = useState<{ order_number: string; total: number } | null>(null)
  const [errorMsg, setErrorMsg] = useState('')

  // Form fields
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [phone, setPhone] = useState('')
  const [deliveryType, setDeliveryType] = useState<'pickup' | 'delivery'>('pickup')
  const [deliveryAddress, setDeliveryAddress] = useState('')
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'mobile_money'>('cash')
  const [pickupOutlet, setPickupOutlet] = useState('Cairo Road')

  // Load cart from localStorage
  useEffect(() => {
    const saved = localStorage.getItem('apex-customer-cart')
    if (saved) {
      const parsed: CartItem[] = JSON.parse(saved)
      if (parsed.length === 0) { window.location.href = '/customer'; return }
      setCart(parsed)
    } else {
      window.location.href = '/customer'
    }
  }, [])

  // Fetch stock levels for all cart products
  useEffect(() => {
    if (cart.length === 0) return
    const fetchStock = async () => {
      const ids = [...new Set(cart.map(c => c.id))]
      const { data } = await supabase
        .from('inventory_batches')
        .select('product_id, quantity')
        .eq('outlet_id', DEFAULT_OUTLET_ID)
        .in('product_id', ids)
        .gt('quantity', 0)

      const levels: Record<string, number> = {}
      ids.forEach(id => { levels[id] = 0 })
      if (data) {
        data.forEach(b => {
          levels[b.product_id] = (levels[b.product_id] || 0) + b.quantity
        })
      }
      setStockLevels(levels)
      setStockLoaded(true)
    }
    fetchStock()
  }, [cart])

  const removeProduct = (productId: string, size: string) => {
    const updated = cart.filter(c => !(c.id === productId && c.size === size))
    setCart(updated)
    localStorage.setItem('apex-customer-cart', JSON.stringify(updated))
    if (updated.length === 0) window.location.href = '/customer'
  }

  // Stock check: sum qty per product across all sizes
  const getProductTotalQty = (productId: string) =>
    cart.filter(c => c.id === productId).reduce((s, c) => s + c.quantity, 0)

  const productExceedsStock = (productId: string) => {
    if (!stockLoaded) return false
    return getProductTotalQty(productId) > (stockLevels[productId] || 0)
  }

  const hasAnyStockIssue = [...new Set(cart.map(c => c.id))].some(id => productExceedsStock(id))

  const allOrderItems = cart.filter(c => c.quantity > 0).map(c => ({
    product_id: c.id,
    quantity: c.quantity,
    unit_price: c.price,
    size: c.size,
  }))

  const totalItemCount = allOrderItems.reduce((s, i) => s + i.quantity, 0)
  const subtotal = allOrderItems.reduce((s, i) => s + i.unit_price * i.quantity, 0)
  const deliveryFee = deliveryType === 'delivery' && subtotal < 500 ? 30 : 0
  const total = subtotal + deliveryFee

  const canPlaceOrder = firstName.trim() && phone.trim() && totalItemCount > 0 && !hasAnyStockIssue &&
    (deliveryType !== 'delivery' || deliveryAddress.trim())

  const handlePlaceOrder = async () => {
    if (!canPlaceOrder) return
    setStep('processing')
    setErrorMsg('')

    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          order_type: 'retail',
          payment_method: paymentMethod,
          delivery_type: deliveryType,
          delivery_address: deliveryType === 'delivery' ? deliveryAddress : `Pickup: ${pickupOutlet}`,
          notes: `Customer: ${firstName} ${lastName}, Phone: ${phone}`,
          items: allOrderItems,
        }),
      })

      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed to place order')

      setOrderResult({ order_number: data.order.order_number, total })
      setStep('success')
      localStorage.removeItem('apex-customer-cart')
    } catch (err: any) {
      setStep('error')
      setErrorMsg(err.message || 'Something went wrong. Please try again.')
    }
  }

  if (cart.length === 0 && step !== 'success') {
    return <div className="min-h-screen bg-[#faf8f5] flex items-center justify-center"><Loader2 className="animate-spin text-[#8b6f47]" size={32} /></div>
  }

  return (
    <div className="min-h-screen bg-[#faf8f5]">
      {/* Nav */}
      <nav className="bg-[#faf8f5] border-b border-[#e8e2da] sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <a href="/" className="flex items-center gap-3 text-[#2c2c2c] hover:text-[#8b6f47] transition-colors">
            <ArrowLeft size={18} />
            <span className="text-[13px] tracking-wider uppercase">Continue Shopping</span>
          </a>
          <a href="/" className="flex items-center gap-2">
            <img src="/images/apex-logo-main.png" alt="Apex" className="h-10 object-contain" style={{ mixBlendMode: 'multiply' }} />
          </a>
          <a href="/customer/my-orders" className="text-[#8b8178] text-[13px] tracking-wider uppercase hover:text-[#2c2c2c] transition-colors">
            My Orders
          </a>
        </div>
      </nav>

      {/* Success State */}
      {step === 'success' && orderResult && (
        <div className="max-w-lg mx-auto px-6 py-20 text-center">
          <div className="w-24 h-24 bg-emerald-50 rounded-full flex items-center justify-center mx-auto mb-6">
            <CheckCircle size={48} className="text-emerald-600" />
          </div>
          <h1 className="text-3xl font-serif font-light text-[#2c2c2c] mb-3">Order Confirmed!</h1>
          <p className="text-[#8b8178] mb-2">Your order has been placed successfully.</p>
          <div className="bg-white border border-[#e8e2da] rounded-2xl p-8 mt-8 mb-8">
            <p className="text-[11px] text-[#8b8178] uppercase tracking-[0.2em] mb-2">Order Number</p>
            <p className="text-2xl font-serif text-[#2c2c2c] mb-4">{orderResult.order_number}</p>
            <p className="text-[11px] text-[#8b8178] uppercase tracking-[0.2em] mb-2">Total Paid</p>
            <p className="text-3xl font-serif font-medium text-[#8b6f47]">{formatPrice(orderResult.total)}</p>
          </div>
          <p className="text-sm text-[#8b8178] mb-8">
            {deliveryType === 'delivery'
              ? 'Your order will be delivered within 1-2 business days in Lusaka.'
              : `Pick up your order at our ${pickupOutlet} outlet. We'll notify you when it's ready.`}
          </p>
          <div className="flex gap-4 justify-center">
            <a href="/" className="bg-[#2c2c2c] text-white px-8 py-3.5 text-[12px] tracking-[0.2em] uppercase hover:bg-[#8b6f47] transition-colors">
              Continue Shopping
            </a>
            <a href="/customer/my-orders" className="border-2 border-[#e8e2da] text-[#2c2c2c] px-8 py-3.5 text-[12px] tracking-[0.2em] uppercase hover:border-[#8b6f47] transition-colors">
              View Orders
            </a>
          </div>
        </div>
      )}

      {/* Error State */}
      {step === 'error' && (
        <div className="max-w-lg mx-auto px-6 py-20 text-center">
          <div className="w-24 h-24 bg-red-50 rounded-full flex items-center justify-center mx-auto mb-6">
            <AlertCircle size={48} className="text-red-500" />
          </div>
          <h1 className="text-3xl font-serif font-light text-[#2c2c2c] mb-3">Something Went Wrong</h1>
          <p className="text-red-500 mb-8">{errorMsg}</p>
          <button onClick={() => setStep('details')} className="bg-[#2c2c2c] text-white px-8 py-3.5 text-[12px] tracking-[0.2em] uppercase hover:bg-[#8b6f47] transition-colors">
            Try Again
          </button>
        </div>
      )}

      {/* Processing State */}
      {step === 'processing' && (
        <div className="max-w-lg mx-auto px-6 py-20 text-center">
          <Loader2 size={48} className="text-[#8b6f47] animate-spin mx-auto mb-6" />
          <h1 className="text-3xl font-serif font-light text-[#2c2c2c] mb-3">Placing Your Order...</h1>
          <p className="text-[#8b8178]">Please wait while we process your order.</p>
        </div>
      )}

      {/* Main Checkout Form */}
      {step === 'details' && (
        <div className="max-w-6xl mx-auto px-6 py-10">
          <h1 className="text-3xl font-serif font-light text-[#2c2c2c] tracking-wide mb-10">Checkout</h1>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
            {/* Left Column - Form */}
            <div className="lg:col-span-2 space-y-8">

              {/* Your Items - Review */}
              <div className="bg-white border border-[#e8e2da] rounded-2xl p-8">
                <h2 className="text-lg font-serif text-[#2c2c2c] mb-6">Your Items</h2>
                <div className="space-y-4">
                  {cart.map(item => {
                    const exceeds = productExceedsStock(item.id)
                    return (
                      <div key={`${item.id}_${item.size}`} className={`flex gap-4 py-3 border-b border-[#f0ebe3] last:border-0 ${exceeds ? 'bg-red-50/30 -mx-2 px-2 rounded-lg' : ''}`}>
                        <div className="w-16 h-20 bg-[#f5f0ea] rounded-lg overflow-hidden flex-shrink-0">
                          <img src={item.image} alt={item.name} className="w-full h-full object-cover" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex justify-between items-start">
                            <div>
                              <p className="font-medium text-[#2c2c2c] text-sm">{item.name}</p>
                              <p className="text-[11px] text-[#8b8178] uppercase tracking-wider mt-0.5">{item.color} &middot; Size {item.size} &middot; Qty {item.quantity}</p>
                            </div>
                            <button onClick={() => removeProduct(item.id, item.size)} className="text-[#c0392b]/50 hover:text-[#c0392b] transition-colors ml-2" title="Remove">
                              <Trash2 size={14} />
                            </button>
                          </div>
                          <div className="flex items-center justify-between mt-2">
                            <span className="font-semibold text-[#2c2c2c] text-sm">{formatPrice(item.price * item.quantity)}</span>
                            {exceeds && (
                              <span className="text-red-500 text-xs flex items-center gap-1">
                                <AlertTriangle size={12} /> Insufficient stock
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
              <div className="bg-white border border-[#e8e2da] rounded-2xl p-8">
                <h2 className="text-lg font-serif text-[#2c2c2c] mb-6">Customer Details</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11px] text-[#8b8178] uppercase tracking-[0.15em] mb-2">First Name *</label>
                    <input
                      type="text"
                      value={firstName}
                      onChange={e => setFirstName(e.target.value)}
                      className="w-full border border-[#e8e2da] rounded-xl px-4 py-3 text-[#2c2c2c] focus:outline-none focus:border-[#8b6f47] transition-colors bg-[#faf8f5]"
                      placeholder="Enter first name"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-[#8b8178] uppercase tracking-[0.15em] mb-2">Last Name</label>
                    <input
                      type="text"
                      value={lastName}
                      onChange={e => setLastName(e.target.value)}
                      className="w-full border border-[#e8e2da] rounded-xl px-4 py-3 text-[#2c2c2c] focus:outline-none focus:border-[#8b6f47] transition-colors bg-[#faf8f5]"
                      placeholder="Enter last name"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] text-[#8b8178] uppercase tracking-[0.15em] mb-2">Phone Number *</label>
                    <input
                      type="tel"
                      value={phone}
                      onChange={e => setPhone(e.target.value)}
                      className="w-full border border-[#e8e2da] rounded-xl px-4 py-3 text-[#2c2c2c] focus:outline-none focus:border-[#8b6f47] transition-colors bg-[#faf8f5]"
                      placeholder="e.g. 0977 123 456"
                    />
                  </div>
                </div>
              </div>

              {/* Delivery Method */}
              <div className="bg-white border border-[#e8e2da] rounded-2xl p-8">
                <h2 className="text-lg font-serif text-[#2c2c2c] mb-6">Delivery Method</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
                  <button
                    onClick={() => setDeliveryType('pickup')}
                    className={`flex items-center gap-4 p-5 rounded-xl border-2 transition-all text-left ${deliveryType === 'pickup' ? 'border-[#8b6f47] bg-[#8b6f47]/5' : 'border-[#e8e2da] hover:border-[#8b8178]'}`}
                  >
                    <Store size={22} className={deliveryType === 'pickup' ? 'text-[#8b6f47]' : 'text-[#8b8178]'} />
                    <div>
                      <p className="font-medium text-[#2c2c2c]">Store Pickup</p>
                      <p className="text-xs text-[#8b8178] mt-0.5">Free · Ready in 1-2 hours</p>
                    </div>
                  </button>
                  <button
                    onClick={() => setDeliveryType('delivery')}
                    className={`flex items-center gap-4 p-5 rounded-xl border-2 transition-all text-left ${deliveryType === 'delivery' ? 'border-[#8b6f47] bg-[#8b6f47]/5' : 'border-[#e8e2da] hover:border-[#8b8178]'}`}
                  >
                    <Truck size={22} className={deliveryType === 'delivery' ? 'text-[#8b6f47]' : 'text-[#8b8178]'} />
                    <div>
                      <p className="font-medium text-[#2c2c2c]">Delivery</p>
                      <p className="text-xs text-[#8b8178] mt-0.5">{subtotal >= 500 ? 'Free · ' : 'K30 · '}1-2 business days</p>
                    </div>
                  </button>
                </div>

                {deliveryType === 'pickup' && (
                  <div>
                    <label className="block text-[11px] text-[#8b8178] uppercase tracking-[0.15em] mb-3">Select Outlet</label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {['Cairo Road', 'Katondo Street'].map(outlet => (
                        <button key={outlet} onClick={() => setPickupOutlet(outlet)} className={`flex items-center gap-3 p-4 rounded-xl border-2 transition-all text-left ${pickupOutlet === outlet ? 'border-[#8b6f47] bg-[#8b6f47]/5' : 'border-[#e8e2da]'}`}>
                          <MapPin size={16} className={pickupOutlet === outlet ? 'text-[#8b6f47]' : 'text-[#8b8178]'} />
                          <div>
                            <p className="font-medium text-sm text-[#2c2c2c]">{outlet}</p>
                            <p className="text-[10px] text-[#8b8178]">{outlet === 'Cairo Road' ? 'Near Society Business Park' : 'Stainley Building, Freedom Way'}</p>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {deliveryType === 'delivery' && (
                  <div>
                    <label className="block text-[11px] text-[#8b8178] uppercase tracking-[0.15em] mb-2">Delivery Address *</label>
                    <textarea
                      value={deliveryAddress}
                      onChange={e => setDeliveryAddress(e.target.value)}
                      rows={3}
                      className="w-full border border-[#e8e2da] rounded-xl px-4 py-3 text-[#2c2c2c] focus:outline-none focus:border-[#8b6f47] transition-colors bg-[#faf8f5] resize-none"
                      placeholder="Enter your full delivery address in Lusaka"
                    />
                    {subtotal < 500 && <p className="text-xs text-[#8b6f47] mt-2">Add {formatPrice(500 - subtotal)} more for free delivery!</p>}
                  </div>
                )}
              </div>

              {/* Payment Method */}
              <div className="bg-white border border-[#e8e2da] rounded-2xl p-8">
                <h2 className="text-lg font-serif text-[#2c2c2c] mb-6">Payment Method</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <button
                    onClick={() => setPaymentMethod('cash')}
                    className={`flex items-center gap-4 p-5 rounded-xl border-2 transition-all text-left ${paymentMethod === 'cash' ? 'border-[#8b6f47] bg-[#8b6f47]/5' : 'border-[#e8e2da] hover:border-[#8b8178]'}`}
                  >
                    <Banknote size={22} className={paymentMethod === 'cash' ? 'text-[#8b6f47]' : 'text-[#8b8178]'} />
                    <div>
                      <p className="font-medium text-[#2c2c2c]">Cash</p>
                      <p className="text-xs text-[#8b8178] mt-0.5">Pay on {deliveryType === 'pickup' ? 'pickup' : 'delivery'}</p>
                    </div>
                  </button>
                  <button
                    onClick={() => setPaymentMethod('mobile_money')}
                    className={`flex items-center gap-4 p-5 rounded-xl border-2 transition-all text-left ${paymentMethod === 'mobile_money' ? 'border-[#8b6f47] bg-[#8b6f47]/5' : 'border-[#e8e2da] hover:border-[#8b8178]'}`}
                  >
                    <Smartphone size={22} className={paymentMethod === 'mobile_money' ? 'text-[#8b6f47]' : 'text-[#8b8178]'} />
                    <div>
                      <p className="font-medium text-[#2c2c2c]">Mobile Money</p>
                      <p className="text-xs text-[#8b8178] mt-0.5">MTN, Airtel, or Zamtel</p>
                    </div>
                  </button>
                </div>
              </div>
            </div>

            {/* Right Column - Order Summary */}
            <div>
              <div className="bg-white border border-[#e8e2da] rounded-2xl p-6 sticky top-24">
                <h2 className="text-lg font-serif text-[#2c2c2c] mb-5">Order Summary</h2>

                {/* Items */}
                <div className="space-y-4 mb-6 max-h-[320px] overflow-y-auto">
                  {cart.map(item => (
                    <div key={`${item.id}_${item.size}`} className="flex gap-3">
                      <div className="w-14 h-16 bg-[#f5f0ea] rounded-lg overflow-hidden flex-shrink-0">
                        <img src={item.image} alt={item.name} className="w-full h-full object-cover" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-[#2c2c2c] truncate">{item.name}</p>
                        <p className="text-[10px] text-[#8b8178] uppercase tracking-wider">{item.color}</p>
                        <div className="flex justify-between text-xs mt-1">
                          <span className="text-[#8b8178]">{item.quantity} &times; {item.size}</span>
                          <span className="font-semibold text-[#2c2c2c]">{formatPrice(item.price * item.quantity)}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Totals */}
                <div className="border-t border-[#f0ebe3] pt-4 space-y-3">
                  <div className="flex justify-between text-sm">
                    <span className="text-[#8b8178]">Subtotal ({totalItemCount} items)</span>
                    <span className="text-[#2c2c2c]">{formatPrice(subtotal)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-[#8b8178]">Delivery</span>
                    <span className={deliveryFee === 0 ? 'text-emerald-600 font-medium' : 'text-[#2c2c2c]'}>
                      {deliveryFee === 0 ? 'Free' : formatPrice(deliveryFee)}
                    </span>
                  </div>
                  <div className="flex justify-between border-t border-[#f0ebe3] pt-3">
                    <span className="font-serif text-[#2c2c2c]">Total</span>
                    <span className="text-2xl font-serif font-medium text-[#8b6f47]">{formatPrice(total)}</span>
                  </div>
                </div>

                {hasAnyStockIssue && (
                  <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-600 space-y-1">
                    <div className="flex items-start gap-2">
                      <AlertTriangle size={14} className="flex-shrink-0 mt-0.5" />
                      <span>Some items exceed available stock. Please reduce quantities:</span>
                    </div>
                    <ul className="ml-6 list-disc space-y-0.5">
                      {[...new Set(cart.map(c => c.id))].filter(id => productExceedsStock(id)).map(id => {
                        const item = cart.find(c => c.id === id)!
                        return (
                          <li key={id}><strong>{item.name}</strong> ({item.color}) — requested {getProductTotalQty(id)}, limited stock available</li>
                        )
                      })}
                    </ul>
                  </div>
                )}

                {/* Place Order Button */}
                <button
                  onClick={handlePlaceOrder}
                  disabled={!canPlaceOrder}
                  className="w-full mt-6 bg-[#2c2c2c] text-white py-4 text-[12px] tracking-[0.2em] uppercase hover:bg-[#8b6f47] transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  Place Order{totalItemCount > 0 ? ` · ${formatPrice(total)}` : ''}
                </button>

                <p className="text-[10px] text-[#8b8178] text-center mt-3 leading-relaxed">
                  By placing your order, you agree to our terms of service.
                  {paymentMethod === 'cash' && ' Payment will be collected on ' + (deliveryType === 'pickup' ? 'pickup.' : 'delivery.')}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
