"use client"

import { useState, useRef, useEffect } from "react"
import Image from "next/image"
import { Truck, Phone, MapPin, Shield, ChevronDown, ChevronUp, MessageCircle, Play, Pause, ShoppingBag, X, Trash2, Check, Plus, Minus, User } from "lucide-react"
import { supabase } from "@/lib/supabase"
import { formatPrice } from "@/lib/pricing"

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

const SIZES_BY_TYPE: Record<string, string[]> = {
  round_neck: ['S', 'M', 'L', 'XL', 'XXL'],
  golf: ['M', 'L', 'XL'],
  kids: ['2-3', '4-5', '6-7', '8-9', '10-11', '12-14'],
  cap: ['One Size'],
}

const typeToCategory: Record<string, string> = {
  round_neck: "shirts",
  golf: "golf",
  kids: "kids",
  cap: "caps",
}

const PROMO_KEYWORDS = ['Promo', '160G', '180G']

const getProductImage = (type: string, color: string): string => {
  const c = color.toLowerCase().replace(/\s+/g, '_')
  if (type === 'round_neck') {
    if (c === 'turquoise') return '/images/products/round_neck_torquise_blue_shirt_on_hanger.png'
    return `/images/products/round_neck_${c}_shirt_on_hanger.png`
  }
  if (type === 'golf') {
    if (c === 'turquoise') return '/images/products/golf_turquoise_blue_shirt.png'
    return `/images/products/golf_${c}_shirt.png`
  }
  if (type === 'kids') {
    if (c === 'turquoise') return '/images/products/round_neck_turquoise_blue_kids_shirt.png'
    return `/images/products/round_neck_${c}_kids_shirt.png`
  }
  if (type === 'cap') {
    if (c === 'turquoise') return '/images/products/turquoise_blue_cap.png'
    return `/images/products/${c}_cap.png`
  }
  return '/images/products/round_neck_white_shirt_on_hanger.png'
}

export default function HomePage() {
  const [activeCategory, setActiveCategory] = useState("shirts")
  const [openFaq, setOpenFaq] = useState<number | null>(null)
  const [videoPaused, setVideoPaused] = useState(false)
  const [products, setProducts] = useState<any[]>([])
  const [cart, setCart] = useState<CartItem[]>([])
  const [showCart, setShowCart] = useState(false)
  const [expandedProduct, setExpandedProduct] = useState<string | null>(null)
  const [pickerSize, setPickerSize] = useState<Record<string, string>>({})
  const [pickerQty, setPickerQty] = useState<Record<string, number>>({})
  const videoRef = useRef<HTMLVideoElement>(null)
  const [cartLoaded, setCartLoaded] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  useEffect(() => {
    const saved = localStorage.getItem('apex-customer-cart')
    if (saved) {
      try { setCart(JSON.parse(saved)) } catch {}
    }
    setCartLoaded(true)
  }, [])

  useEffect(() => {
    if (cartLoaded) {
      localStorage.setItem('apex-customer-cart', JSON.stringify(cart))
    }
  }, [cart, cartLoaded])

  const isInCart = (productId: string) => cart.some(i => i.id === productId)

  const addToCart = (product: any, size: string, qty: number) => {
    setCart(prev => {
      const existing = prev.find(i => i.id === product.id && i.size === size)
      if (existing) {
        return prev.map(i => i.id === product.id && i.size === size ? { ...i, quantity: i.quantity + qty } : i)
      }
      return [...prev, { id: product.id, name: product.name, color: product.color, price: product.price, image: product.image, type: product.type, size, quantity: qty }]
    })
    setShowCart(true)
    setExpandedProduct(null)
  }

  const updateCartItemQty = (productId: string, size: string, newQty: number) => {
    if (newQty < 1) {
      removeFromCart(productId, size)
      return
    }
    setCart(prev => prev.map(i => i.id === productId && i.size === size ? { ...i, quantity: newQty } : i))
  }

  const removeFromCart = (id: string, size?: string) => {
    if (size !== undefined) {
      setCart(prev => prev.filter(i => !(i.id === id && i.size === size)))
    } else {
      setCart(prev => prev.filter(i => i.id !== id))
    }
  }

  const cartCount = cart.reduce((sum, i) => sum + i.quantity, 0)
  const cartTotal = cart.reduce((sum, i) => sum + i.price * i.quantity, 0)

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const { data, error } = await supabase
          .from('products')
          .select('*')
          .order('name')

        if (error) throw error
        if (data && data.length > 0) {
          const filtered = data.filter(p =>
            !PROMO_KEYWORDS.some(k => p.name.includes(k)) &&
            ['round_neck', 'golf', 'kids', 'cap'].includes(p.type)
          )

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

          const mapped = filtered.map(p => ({
            id: p.id,
            name: p.name,
            category: typeToCategory[p.type] || p.type,
            type: p.type,
            price: Number(p.retail_price),
            color: p.color,
            image: getProductImage(p.type, p.color),
            stock: stockMap[p.id] || 0,
          }))
          setProducts(mapped)
        }
      } catch (err) {
        console.error('Failed to fetch products:', err)
      }
    }
    fetchProducts()
  }, [])

  const categories = [
    { key: "shirts", label: "Round Neck" },
    { key: "golf", label: "Golf Shirts" },
    { key: "kids", label: "Kids" },
    { key: "caps", label: "Caps" },
  ]

  const shopCategories = [
    { label: "Adult Round Necks", image: "/images/products/round_neck_beige_shirt_on_hanger.png", key: "shirts" },
    { label: "Adult Golf Shirts", image: "/images/products/golf_navy_blue_shirt.png", key: "golf" },
    { label: "Kids Shirts", image: "/images/products/round_neck_blue_kids_shirt.png", key: "kids" },
    { label: "Caps", image: "/images/products/red_cap.png", key: "caps" },
  ]

  const faqs = [
    { q: "Do you offer bulk or wholesale pricing?", a: "Yes! We offer wholesale prices for orders of 20+ items. Contact us on WhatsApp for custom quotes on bulk orders." },
    { q: "What sizes are available?", a: "Round neck shirts come in S, M, L, XL, and XXL. Golf shirts in M, L, XL. Kids shirts in ages 2-14. Caps are one-size-fits-all." },
    { q: "How long does delivery take?", a: "Within Lusaka, delivery takes 1-2 business days. You can also pick up for free at our Cairo Road or Katondo Street outlet." },
    { q: "Can I return or exchange an item?", a: "Yes, unused items can be exchanged within 7 days of purchase. Bring the receipt to any outlet." },
    { q: "Do you do custom branding and printing?", a: "Yes! We offer screen printing and embroidery services for businesses and events. Minimum order of 20 pieces applies." },
  ]

  const filteredProducts = products.filter((p) => p.category === activeCategory)

  const toggleVideo = () => {
    if (videoRef.current) {
      if (videoPaused) {
        videoRef.current.play()
      } else {
        videoRef.current.pause()
      }
      setVideoPaused(!videoPaused)
    }
  }

  return (
    <div className="min-h-screen bg-[#faf8f5]">
      {/* Top Announcement Bar */}
      <div className="bg-[#2c2c2c] text-white text-center py-2.5 text-xs tracking-widest uppercase">
        Free delivery in Lusaka on orders over K500 &nbsp;&bull;&nbsp; Proudly Zambian
      </div>

      {/* Navigation */}
      <nav className="bg-[#faf8f5] border-b border-[#e8e2da] sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex justify-between items-center py-4">
            {/* Mobile menu button */}
            <button onClick={() => setMobileMenuOpen(!mobileMenuOpen)} className="lg:hidden p-2 -ml-2 text-[#2c2c2c]">
              {mobileMenuOpen ? <X size={22} /> : <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" /></svg>}
            </button>

            {/* Left nav links — desktop only */}
            <div className="hidden lg:flex items-center gap-8">
              <a href="#products" className="text-[#2c2c2c] text-[13px] tracking-wider uppercase hover:text-[#8b6f47] transition-colors">Shop</a>
              <a href="#our-story" className="text-[#2c2c2c] text-[13px] tracking-wider uppercase hover:text-[#8b6f47] transition-colors">Our Story</a>
              <a href="https://chat.whatsapp.com/IKVWvnJldR4DcI0tHqF5FR" target="_blank" rel="noopener noreferrer" className="text-[#2c2c2c] text-[13px] tracking-wider uppercase hover:text-[#8b6f47] transition-colors">Wholesale</a>
            </div>

            {/* Centered logo */}
            <a href="/" className="absolute left-1/2 -translate-x-1/2 flex items-center gap-3">
              <img src="/images/apex-logo-main.png" alt="Apex T-Shirts" className="h-10 sm:h-12 object-contain" style={{ mixBlendMode: 'multiply' }} />
            </a>

            {/* Right nav — Cart always visible, others desktop */}
            <div className="flex items-center gap-4 sm:gap-6">
              <a href="/login" className="hidden sm:flex text-[#2c2c2c] text-[13px] tracking-wider uppercase hover:text-[#8b6f47] transition-colors items-center gap-1.5">
                <User size={15} /> Sign In
              </a>
              <a href="/register" className="hidden lg:block text-[#8b6f47] text-[13px] tracking-wider uppercase hover:text-[#2c2c2c] transition-colors font-medium">Register</a>
              <a href="/customer/my-orders" className="hidden lg:block text-[#2c2c2c] text-[13px] tracking-wider uppercase hover:text-[#8b6f47] transition-colors">Orders</a>
              <button onClick={() => setShowCart(true)} className="relative text-[#2c2c2c] hover:text-[#8b6f47] transition-colors p-1">
                <ShoppingBag size={22} />
                {cartCount > 0 && (
                  <span className="absolute -top-2 -right-2 bg-[#8b6f47] text-white text-[10px] font-bold w-5 h-5 rounded-full flex items-center justify-center">{cartCount}</span>
                )}
              </button>
            </div>
          </div>

          {/* Mobile menu dropdown */}
          {mobileMenuOpen && (
            <div className="lg:hidden border-t border-[#e8e2da] py-4 space-y-3">
              <a href="#products" onClick={() => setMobileMenuOpen(false)} className="block text-[#2c2c2c] text-sm tracking-wider uppercase py-2 hover:text-[#8b6f47]">Shop</a>
              <a href="#our-story" onClick={() => setMobileMenuOpen(false)} className="block text-[#2c2c2c] text-sm tracking-wider uppercase py-2 hover:text-[#8b6f47]">Our Story</a>
              <a href="https://chat.whatsapp.com/IKVWvnJldR4DcI0tHqF5FR" target="_blank" rel="noopener noreferrer" className="block text-[#2c2c2c] text-sm tracking-wider uppercase py-2 hover:text-[#8b6f47]">Wholesale</a>
              <a href="/login" className="block text-[#2c2c2c] text-sm tracking-wider uppercase py-2 hover:text-[#8b6f47]">Sign In</a>
              <a href="/register" className="block text-[#8b6f47] text-sm tracking-wider uppercase py-2 font-medium">Register</a>
              <a href="/customer/my-orders" className="block text-[#2c2c2c] text-sm tracking-wider uppercase py-2 hover:text-[#8b6f47]">My Orders</a>
            </div>
          )}
        </div>
      </nav>

      {/* Hero Section - Full-width video background */}
      <section className="relative h-[70vh] sm:h-[85vh] min-h-[500px] sm:min-h-[600px] overflow-hidden">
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
        <div className="absolute inset-0 bg-[#2c2c2c]/50" />

        <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-6">
          <p className="text-white/80 text-sm tracking-[0.35em] uppercase mb-6 font-light">Premium Quality &bull; Proudly Zambian</p>
          <h1 className="text-white text-3xl sm:text-5xl md:text-7xl font-serif font-light leading-tight mb-6 max-w-3xl">
            Bring Home the<br />Beauty of Style
          </h1>
          <p className="text-white/70 text-lg font-light max-w-xl mb-10 leading-relaxed">
            Handpicked shirts, golf polos, and caps for individuals, families, and businesses across Zambia.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 flex-wrap justify-center">
            <a href="#products" className="bg-white text-[#2c2c2c] px-8 sm:px-10 py-3.5 sm:py-4 text-[13px] tracking-[0.2em] uppercase hover:bg-[#8b6f47] hover:text-white transition-all duration-300 text-center">
              Shop Collection
            </a>
            <a href="https://chat.whatsapp.com/IKVWvnJldR4DcI0tHqF5FR" target="_blank" rel="noopener noreferrer" className="border border-white/50 text-white px-8 sm:px-10 py-3.5 sm:py-4 text-[13px] tracking-[0.2em] uppercase hover:bg-white/10 transition-all duration-300 inline-flex items-center justify-center gap-2">
              <MessageCircle size={16} /> WhatsApp Us
            </a>
          </div>
        </div>

        <button
          onClick={toggleVideo}
          className="absolute bottom-6 right-6 w-10 h-10 bg-white/20 backdrop-blur-sm rounded-full flex items-center justify-center text-white hover:bg-white/30 transition-all"
        >
          {videoPaused ? <Play size={16} /> : <Pause size={16} />}
        </button>
      </section>

      {/* Category Strip */}
      <section className="py-16 bg-[#faf8f5]">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-serif font-light text-[#2c2c2c] tracking-wide">Shop by Category</h2>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            {shopCategories.map((cat) => (
              <button
                key={cat.label}
                onClick={() => { setActiveCategory(cat.key); document.getElementById("products")?.scrollIntoView({ behavior: "smooth" }) }}
                className="group text-center"
              >
                <div className="relative aspect-square rounded-full overflow-hidden mb-4 border-2 border-transparent group-hover:border-[#8b6f47] transition-all duration-300 mx-auto w-32 h-32 lg:w-full lg:h-auto lg:aspect-square">
                  <Image src={cat.image} alt={cat.label} fill sizes="(max-width: 768px) 128px, 25vw" className="object-cover group-hover:scale-110 transition-transform duration-500" />
                </div>
                <p className="text-[#2c2c2c] text-sm tracking-wider uppercase font-medium group-hover:text-[#8b6f47] transition-colors">{cat.label}</p>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Trust Bar */}
      <section className="bg-[#f0ebe3] border-y border-[#e0d8cc]">
        <div className="max-w-7xl mx-auto px-6 py-8 grid grid-cols-2 md:flex md:justify-center gap-6 md:gap-16">
          <div className="flex items-center gap-3 text-[#5a4a3a] justify-center">
            <Truck size={20} className="flex-shrink-0" />
            <span className="text-[11px] md:text-[13px] tracking-wider uppercase">Lusaka Delivery</span>
          </div>
          <div className="flex items-center gap-3 text-[#5a4a3a] justify-center">
            <Shield size={20} className="flex-shrink-0" />
            <span className="text-[11px] md:text-[13px] tracking-wider uppercase">Quality Guaranteed</span>
          </div>
          <div className="flex items-center gap-3 text-[#5a4a3a] justify-center">
            <Phone size={20} className="flex-shrink-0" />
            <span className="text-[11px] md:text-[13px] tracking-wider uppercase">WhatsApp Support</span>
          </div>
          <div className="flex items-center gap-3 text-[#5a4a3a] justify-center">
            <MapPin size={20} className="flex-shrink-0" />
            <span className="text-[11px] md:text-[13px] tracking-wider uppercase">2 Outlets in Lusaka</span>
          </div>
        </div>
      </section>

      {/* Products Section */}
      <section id="products" className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-serif font-light text-[#2c2c2c] tracking-wide mb-3">Our Collection</h2>
            <p className="text-[#8b8178] font-light">Premium shirts for every occasion, from everyday wear to business essentials.</p>
          </div>

          {/* Category Tabs */}
          <div className="flex justify-start sm:justify-center gap-1 mb-12 border-b border-[#e8e2da] overflow-x-auto scrollbar-hide">
            {categories.map((cat) => (
              <button
                key={cat.key}
                onClick={() => setActiveCategory(cat.key)}
                className={`px-6 py-3 text-[13px] tracking-wider uppercase transition-all border-b-2 -mb-px ${
                  activeCategory === cat.key
                    ? "border-[#2c2c2c] text-[#2c2c2c]"
                    : "border-transparent text-[#8b8178] hover:text-[#2c2c2c]"
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          {/* Products Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-6">
            {filteredProducts.map((product) => {
              const inCart = isInCart(product.id)
              const isExpanded = expandedProduct === product.id
              const sizes = SIZES_BY_TYPE[product.type] || ['S', 'M', 'L', 'XL', 'XXL']
              const isCap = product.type === 'cap'
              const currentSize = pickerSize[product.id] || sizes[0]
              const currentQty = pickerQty[product.id] || 1
              const outOfStock = product.stock === 0

              return (
              <div key={product.id} className={`group relative ${outOfStock ? 'opacity-50 pointer-events-none' : ''}`}>
                <div className="relative aspect-[3/4] overflow-hidden mb-4 bg-[#f5f0ea] rounded-lg">
                  <Image
                    src={product.image}
                    alt={product.name}
                    fill
                    sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 20vw"
                    className={`object-cover transition-transform duration-700 ${isCap ? 'scale-[0.8] group-hover:scale-[0.84]' : 'group-hover:scale-105'} ${outOfStock ? 'grayscale' : ''}`}
                  />
                  <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-all duration-300" />

                  {outOfStock && (
                    <div className="absolute inset-0 flex items-center justify-center">
                      <span className="bg-[#2c2c2c]/80 text-white text-[10px] tracking-[0.2em] uppercase px-4 py-2 rounded-full">Out of Stock</span>
                    </div>
                  )}

                  {inCart && !isExpanded && (
                    <div className="absolute top-2 right-2 bg-[#8b6f47] text-white w-6 h-6 rounded-full flex items-center justify-center">
                      <Check size={14} />
                    </div>
                  )}

                  {!isExpanded && (
                    <div className="absolute bottom-0 left-0 right-0 p-3 translate-y-full group-hover:translate-y-0 transition-transform duration-300">
                      <button
                        onClick={() => {
                          if (isCap) {
                            addToCart(product, 'One Size', 1)
                          } else {
                            setPickerSize(prev => ({ ...prev, [product.id]: sizes[0] }))
                            setPickerQty(prev => ({ ...prev, [product.id]: 1 }))
                            setExpandedProduct(product.id)
                          }
                        }}
                        className="w-full py-2.5 text-[11px] tracking-[0.2em] uppercase transition-colors flex items-center justify-center gap-2 bg-[#2c2c2c] text-white hover:bg-[#8b6f47]"
                      >
                        <ShoppingBag size={14} /> {isCap ? 'Add to Cart' : 'Select Size'}
                      </button>
                    </div>
                  )}

                  {isExpanded && (
                    <div className="absolute inset-0 bg-white/95 backdrop-blur-sm flex flex-col justify-end p-4 animate-in fade-in duration-200">
                      <button
                        onClick={() => setExpandedProduct(null)}
                        className="absolute top-2 right-2 text-[#8b8178] hover:text-[#2c2c2c] transition-colors"
                      >
                        <X size={16} />
                      </button>

                      <div className="mb-3">
                        <p className="text-[10px] text-[#8b8178] uppercase tracking-[0.15em] mb-2">Size</p>
                        <div className="flex flex-wrap gap-1.5">
                          {sizes.map(s => (
                            <button
                              key={s}
                              onClick={() => setPickerSize(prev => ({ ...prev, [product.id]: s }))}
                              className={`px-2.5 py-1.5 text-[11px] border rounded-md transition-all ${
                                currentSize === s
                                  ? 'bg-[#2c2c2c] text-white border-[#2c2c2c]'
                                  : 'bg-white text-[#2c2c2c] border-[#e8e2da] hover:border-[#8b6f47]'
                              }`}
                            >
                              {s}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="mb-3">
                        <p className="text-[10px] text-[#8b8178] uppercase tracking-[0.15em] mb-2">Qty</p>
                        <div className="flex items-center border border-[#e8e2da] rounded-lg w-fit">
                          <button
                            onClick={() => setPickerQty(prev => ({ ...prev, [product.id]: Math.max(1, currentQty - 1) }))}
                            className="w-8 h-8 flex items-center justify-center hover:bg-[#f0ebe3] transition-colors rounded-l-lg"
                          >
                            <Minus size={12} />
                          </button>
                          <span className="w-10 text-center text-sm font-semibold border-x border-[#e8e2da]">{currentQty}</span>
                          <button
                            onClick={() => setPickerQty(prev => ({ ...prev, [product.id]: currentQty + 1 }))}
                            className="w-8 h-8 flex items-center justify-center hover:bg-[#f0ebe3] transition-colors rounded-r-lg"
                          >
                            <Plus size={12} />
                          </button>
                        </div>
                      </div>

                      <button
                        onClick={() => addToCart(product, currentSize, currentQty)}
                        className="w-full py-2.5 bg-[#2c2c2c] text-white text-[11px] tracking-[0.2em] uppercase hover:bg-[#8b6f47] transition-colors flex items-center justify-center gap-2"
                      >
                        <ShoppingBag size={14} /> Add to Cart &middot; {formatPrice(product.price * currentQty)}
                      </button>
                    </div>
                  )}
                </div>
                <div className="text-center">
                  <p className="text-[11px] text-[#8b8178] uppercase tracking-[0.2em] mb-0.5">{product.color}</p>
                  <p className="text-[#2c2c2c] font-medium text-sm">{formatPrice(product.price)}</p>
                </div>
              </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* Story/Mission Section */}
      <section id="our-story" className="relative overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-2 min-h-[500px]">
          <div className="relative h-[400px] lg:h-auto bg-[#f0ebe3]">
            <Image src="/images/products/collection-roundneck.jpg" alt="Our Collection" fill className="object-cover" sizes="50vw" />
          </div>
          <div className="bg-[#f0ebe3] flex items-center justify-center p-12 lg:p-20">
            <div className="max-w-md">
              <p className="text-[#8b6f47] text-[12px] tracking-[0.3em] uppercase mb-6">Our Story</p>
              <h2 className="text-3xl lg:text-4xl font-serif font-light text-[#2c2c2c] leading-snug mb-6">
                Dressing Zambia,<br />One Shirt at a Time
              </h2>
              <p className="text-[#6b6158] leading-relaxed mb-4">
                Since 2020, Apex Shirts has been providing premium quality clothing to individuals and businesses
                across Lusaka. From our two outlets on Cairo Road and Katondo Street, we serve customers with
                round neck shirts, golf polos, kids clothing, and caps in every color imaginable.
              </p>
              <p className="text-[#6b6158] leading-relaxed mb-8">
                We also offer custom branding, screen printing, and embroidery services for companies, schools,
                and events.
              </p>
              <a href="https://chat.whatsapp.com/IKVWvnJldR4DcI0tHqF5FR" target="_blank" rel="noopener noreferrer" className="inline-block border-b-2 border-[#2c2c2c] text-[#2c2c2c] text-[13px] tracking-[0.2em] uppercase pb-1 hover:border-[#8b6f47] hover:text-[#8b6f47] transition-all">
                Learn More
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Outlets Section */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center mb-14">
            <h2 className="text-3xl font-serif font-light text-[#2c2c2c] tracking-wide mb-3">Visit Our Outlets</h2>
            <p className="text-[#8b8178] font-light">Find us in the heart of Lusaka.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="bg-[#faf8f5] p-10 border border-[#e8e2da] text-center group hover:shadow-lg transition-shadow">
              <MapPin size={24} className="text-[#8b6f47] mx-auto mb-5" />
              <h3 className="font-serif text-xl text-[#2c2c2c] mb-3">Cairo Road</h3>
              <p className="text-[#8b8178] text-sm leading-relaxed mb-5">Near Society Business Park,<br />Cairo Road, Lusaka</p>
              <a href="tel:0973903923" className="text-[#8b6f47] text-sm tracking-wider hover:underline">0973903923</a>
            </div>
            <div className="bg-[#faf8f5] p-10 border border-[#e8e2da] text-center group hover:shadow-lg transition-shadow">
              <MapPin size={24} className="text-[#8b6f47] mx-auto mb-5" />
              <h3 className="font-serif text-xl text-[#2c2c2c] mb-3">Katondo Street</h3>
              <p className="text-[#8b8178] text-sm leading-relaxed mb-5">Stainley Building, Freedom Way<br />&amp; Katondo Street, Lusaka</p>
              <a href="tel:0777600491" className="text-[#8b6f47] text-sm tracking-wider hover:underline">0777600491</a>
            </div>
            <div className="bg-[#faf8f5] p-10 border border-[#e8e2da] text-center group hover:shadow-lg transition-shadow">
              <MessageCircle size={24} className="text-[#8b6f47] mx-auto mb-5" />
              <h3 className="font-serif text-xl text-[#2c2c2c] mb-3">WhatsApp Sales</h3>
              <p className="text-[#8b8178] text-sm leading-relaxed mb-5">Bulk orders, custom quotes,<br />and branding inquiries</p>
              <a href="https://chat.whatsapp.com/IKVWvnJldR4DcI0tHqF5FR" target="_blank" rel="noopener noreferrer" className="text-[#8b6f47] text-sm tracking-wider hover:underline">Join Group Chat &rarr;</a>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section className="py-20 bg-[#faf8f5]">
        <div className="max-w-3xl mx-auto px-6">
          <div className="text-center mb-14">
            <h2 className="text-3xl font-serif font-light text-[#2c2c2c] tracking-wide mb-3">Frequently Asked Questions</h2>
            <p className="text-[#8b8178] font-light">Everything you need to know about our products and services.</p>
          </div>
          <div className="space-y-3">
            {faqs.map((faq, idx) => (
              <div key={idx} className="bg-white border border-[#e8e2da] overflow-hidden">
                <button
                  onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                  className="w-full flex justify-between items-center px-8 py-6 text-left"
                >
                  <span className="text-[#2c2c2c] font-medium">{faq.q}</span>
                  {openFaq === idx ? <ChevronUp size={18} className="text-[#8b8178] flex-shrink-0" /> : <ChevronDown size={18} className="text-[#8b8178] flex-shrink-0" />}
                </button>
                {openFaq === idx && (
                  <div className="px-8 pb-6">
                    <p className="text-[#6b6158] leading-relaxed">{faq.a}</p>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* WhatsApp CTA Banner */}
      <section className="bg-[#2c2c2c] py-20">
        <div className="max-w-3xl mx-auto px-6 text-center">
          <p className="text-[#8b6f47] text-[12px] tracking-[0.3em] uppercase mb-6">Stay Connected</p>
          <h2 className="text-white text-3xl lg:text-4xl font-serif font-light mb-4">Shop with Purpose</h2>
          <p className="text-white/60 font-light mb-10 max-w-lg mx-auto leading-relaxed">
            Join our WhatsApp community for new arrivals, special offers, and bulk order inquiries that make a difference.
          </p>
          <a href="https://chat.whatsapp.com/IKVWvnJldR4DcI0tHqF5FR" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-3 bg-[#25D366] text-white px-10 py-4 text-[13px] tracking-[0.2em] uppercase hover:bg-[#1da851] transition-all">
            <MessageCircle size={18} /> Join WhatsApp Group
          </a>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-[#2c2c2c] text-white border-t border-[#3d3d3d]">
        <div className="max-w-7xl mx-auto px-6 py-16">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-12">
            {/* Brand */}
            <div>
              <div className="w-14 h-14 bg-white rounded-xl overflow-hidden p-1 mb-3">
                <img src="/images/apex-logo-main.png" alt="Apex T-Shirts" className="w-full h-full object-contain" />
              </div>
              <p className="text-xl font-serif tracking-[0.1em] mb-1">APEX SHIRTS</p>
              <p className="text-[10px] tracking-[0.3em] uppercase text-[#8b6f47] mb-5">Lusaka &bull; Zambia</p>
              <p className="text-[#999] text-sm leading-relaxed">Premium quality shirts for every occasion. Proudly Zambian since 2020.</p>
            </div>
            {/* Products */}
            <div>
              <h4 className="text-[12px] uppercase tracking-[0.2em] text-[#ccc] mb-5">Products</h4>
              <ul className="space-y-3">
                <li><button onClick={() => { setActiveCategory("shirts"); document.getElementById("products")?.scrollIntoView({ behavior: "smooth" }) }} className="text-[#999] text-sm hover:text-white transition-colors">Round Neck Shirts</button></li>
                <li><button onClick={() => { setActiveCategory("golf"); document.getElementById("products")?.scrollIntoView({ behavior: "smooth" }) }} className="text-[#999] text-sm hover:text-white transition-colors">Golf Shirts</button></li>
                <li><button onClick={() => { setActiveCategory("kids"); document.getElementById("products")?.scrollIntoView({ behavior: "smooth" }) }} className="text-[#999] text-sm hover:text-white transition-colors">Kids Range</button></li>
                <li><button onClick={() => { setActiveCategory("caps"); document.getElementById("products")?.scrollIntoView({ behavior: "smooth" }) }} className="text-[#999] text-sm hover:text-white transition-colors">Caps</button></li>
              </ul>
            </div>
            {/* Customer Care */}
            <div>
              <h4 className="text-[12px] uppercase tracking-[0.2em] text-[#ccc] mb-5">Customer Care</h4>
              <ul className="space-y-3">
                <li><a href="/customer/my-orders" className="text-[#999] text-sm hover:text-white transition-colors">My Orders</a></li>
                <li><a href="/login" className="text-[#999] text-sm hover:text-white transition-colors">Sign In</a></li>
                <li><a href="/register" className="text-[#999] text-sm hover:text-white transition-colors">Create Account</a></li>
                <li><a href="https://chat.whatsapp.com/IKVWvnJldR4DcI0tHqF5FR" target="_blank" rel="noopener noreferrer" className="text-[#999] text-sm hover:text-white transition-colors">Wholesale Inquiries</a></li>
                <li><a href="https://chat.whatsapp.com/IKVWvnJldR4DcI0tHqF5FR" target="_blank" rel="noopener noreferrer" className="text-[#999] text-sm hover:text-white transition-colors">Custom Branding</a></li>
              </ul>
            </div>
            {/* Contact */}
            <div>
              <h4 className="text-[12px] uppercase tracking-[0.2em] text-[#ccc] mb-5">Find Us</h4>
              <ul className="space-y-3 text-sm text-[#999]">
                <li>Cairo Road, Lusaka</li>
                <li>Katondo Street, Lusaka</li>
                <li><a href="tel:0973903923" className="hover:text-white transition-colors">0973903923</a></li>
                <li><a href="tel:0777600491" className="hover:text-white transition-colors">0777600491</a></li>
              </ul>
            </div>
          </div>
          <div className="border-t border-[#3d3d3d] mt-14 pt-8">
            <div className="flex items-center justify-center gap-3 mb-4">
              <span className="text-[#666] text-xs tracking-wider">Powered by</span>
              <img src="/images/dreampark-logo.jpg" alt="Dream Park Innovations" className="h-8 object-contain rounded" style={{ mixBlendMode: 'screen' }} />
            </div>
            <p className="text-[#666] text-xs tracking-wider text-center">
              &copy; 2026 Apex Shirts. All rights reserved.
              &nbsp;&nbsp;&bull;&nbsp;&nbsp;
              <a href="/terms" className="text-[#888] hover:text-[#ccc] transition-colors">Terms</a>
              &nbsp;&nbsp;&bull;&nbsp;&nbsp;
              <a href="/privacy" className="text-[#888] hover:text-[#ccc] transition-colors">Privacy</a>
              &nbsp;&nbsp;&bull;&nbsp;&nbsp;
              <a href="/staff-login" className="text-[#444] hover:text-[#666] transition-colors">Portal</a>
            </p>
          </div>
        </div>
      </footer>

      {/* Cart Drawer */}
      {showCart && (
        <div className="fixed inset-0 z-[100]">
          <div className="absolute inset-0 bg-black/50" onClick={() => setShowCart(false)} />
          <div className="absolute right-0 top-0 h-full w-full max-w-md bg-white shadow-2xl flex flex-col animate-in slide-in-from-right">
            <div className="flex items-center justify-between px-6 py-5 border-b border-[#e8e2da]">
              <div className="flex items-center gap-3">
                <ShoppingBag size={20} className="text-[#2c2c2c]" />
                <h2 className="text-lg font-serif font-medium text-[#2c2c2c]">Shopping Bag</h2>
                {cartCount > 0 && <span className="text-sm text-[#8b8178]">({cartCount} items)</span>}
              </div>
              <button onClick={() => setShowCart(false)} className="text-[#8b8178] hover:text-[#2c2c2c] transition-colors">
                <X size={20} />
              </button>
            </div>

            {cart.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center px-6 text-center">
                <ShoppingBag size={56} className="text-[#e8e2da] mb-4" />
                <p className="text-[#2c2c2c] font-serif text-xl mb-2">Your bag is empty</p>
                <p className="text-[#8b8178] text-sm mb-6">Browse our collection and add items you love.</p>
                <button onClick={() => { setShowCart(false); document.getElementById("products")?.scrollIntoView({ behavior: "smooth" }) }} className="bg-[#2c2c2c] text-white px-8 py-3 text-[12px] tracking-[0.2em] uppercase hover:bg-[#8b6f47] transition-colors">
                  Continue Shopping
                </button>
              </div>
            ) : (
              <>
                <div className="flex-1 overflow-y-auto px-6 py-4 space-y-3">
                  {cart.map(item => (
                    <div key={`${item.id}_${item.size}`} className="flex gap-4 py-3 border-b border-[#f0ebe3] last:border-0">
                      <div className="w-16 h-20 bg-[#f5f0ea] rounded-lg overflow-hidden flex-shrink-0 relative">
                        <Image src={item.image} alt={item.name} fill sizes="64px" className="object-cover" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="font-medium text-[#2c2c2c] text-sm">{item.name}</h3>
                        <p className="text-[11px] text-[#8b8178] uppercase tracking-wider mt-0.5">{item.color} &middot; {item.size}</p>
                        <div className="flex items-center justify-between mt-2">
                          <div className="flex items-center border border-[#e8e2da] rounded-lg">
                            <button
                              onClick={() => updateCartItemQty(item.id, item.size, item.quantity - 1)}
                              className="w-7 h-7 flex items-center justify-center hover:bg-[#f0ebe3] transition-colors rounded-l-lg"
                            >
                              <Minus size={11} />
                            </button>
                            <span className="w-8 text-center text-xs font-semibold border-x border-[#e8e2da]">{item.quantity}</span>
                            <button
                              onClick={() => updateCartItemQty(item.id, item.size, item.quantity + 1)}
                              className="w-7 h-7 flex items-center justify-center hover:bg-[#f0ebe3] transition-colors rounded-r-lg"
                            >
                              <Plus size={11} />
                            </button>
                          </div>
                          <p className="font-semibold text-[#2c2c2c] text-sm">{formatPrice(item.price * item.quantity)}</p>
                        </div>
                      </div>
                      <button onClick={() => removeFromCart(item.id, item.size)} className="text-[#c0392b]/60 hover:text-[#c0392b] transition-colors self-center" title="Remove">
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ))}
                </div>

                <div className="border-t border-[#e8e2da] px-6 py-5 space-y-4 bg-[#faf8f5]">
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-[#8b8178]">{cartCount} item{cartCount !== 1 ? 's' : ''}</span>
                    <span className="text-lg font-serif font-medium text-[#2c2c2c]">{formatPrice(cartTotal)}</span>
                  </div>
                  <a href="/customer/checkout" className="block w-full bg-[#2c2c2c] text-white text-center py-4 text-[12px] tracking-[0.2em] uppercase hover:bg-[#8b6f47] transition-colors">
                    Proceed to Checkout &middot; {formatPrice(cartTotal)}
                  </a>
                  <button onClick={() => setShowCart(false)} className="w-full text-center py-2 text-[#8b8178] text-[12px] tracking-[0.2em] uppercase hover:text-[#2c2c2c] transition-colors">
                    Continue Shopping
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
