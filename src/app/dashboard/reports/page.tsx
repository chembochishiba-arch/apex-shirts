"use client"

import { useState, useEffect, useMemo } from "react"
import { Download, FileText, ShoppingCart, Package, BarChart3, TrendingUp, TrendingDown, DollarSign, Calendar, ArrowUpRight, ArrowDownRight } from "lucide-react"
import { formatPrice } from "@/lib/pricing"
import { supabase } from "@/lib/supabase"

interface MonthlyData {
  month: string
  label: string
  revenue: number
  orders: number
  items: number
  expenses: number
}

interface ProductData {
  name: string
  category: string
  quantity: number
  revenue: number
  image: string
}

interface PaymentData {
  method: string
  amount: number
  count: number
}

interface ExpenseData {
  category: string
  amount: number
}

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

const PRODUCT_IMAGES: Record<string, string> = {
  round_neck: '/images/products/round_neck_white_shirt_on_hanger.png',
  golf_shirt: '/images/products/golf_blue_shirt.png',
  cap: '/images/products/black_cap.png',
  kids: '/images/products/round_neck_white_kids_shirt.png',
}

export default function ReportsPage() {
  const [viewMode, setViewMode] = useState<'monthly' | 'daily'>('monthly')
  const [selectedMonth, setSelectedMonth] = useState('2025-12')
  const [monthlyData, setMonthlyData] = useState<MonthlyData[]>([])
  const [productData, setProductData] = useState<ProductData[]>([])
  const [paymentData, setPaymentData] = useState<PaymentData[]>([])
  const [expenseData, setExpenseData] = useState<ExpenseData[]>([])
  const [dailyDetails, setDailyDetails] = useState<{ date: string; revenue: number; orders: number }[]>([])
  const [loading, setLoading] = useState(true)

  // Fetch monthly trends (all months)
  useEffect(() => {
    const fetchMonthlyTrends = async () => {
      try {
        const { data: orders } = await supabase
          .from('orders')
          .select('total_amount, created_at, status')
          .neq('status', 'cancelled')
          .order('created_at')

        if (!orders) return

        const byMonth: Record<string, { revenue: number; orders: number }> = {}
        orders.forEach((o: any) => {
          const m = o.created_at.substring(0, 7)
          if (!byMonth[m]) byMonth[m] = { revenue: 0, orders: 0 }
          byMonth[m].revenue += Number(o.total_amount)
          byMonth[m].orders++
        })

        // Fetch expenses
        const { data: expenses } = await supabase
          .from('daily_expenses')
          .select('expense_date, amount')

        const expByMonth: Record<string, number> = {}
        expenses?.forEach((e: any) => {
          const m = e.expense_date.substring(0, 7)
          if (!expByMonth[m]) expByMonth[m] = 0
          expByMonth[m] += Number(e.amount)
        })

        // Fetch order items for item count
        const { data: items } = await supabase
          .from('order_items')
          .select('quantity, order_id, orders!inner(created_at, status)')

        const itemsByMonth: Record<string, number> = {}
        items?.forEach((i: any) => {
          const m = i.orders.created_at.substring(0, 7)
          if (!itemsByMonth[m]) itemsByMonth[m] = 0
          itemsByMonth[m] += Number(i.quantity)
        })

        const months = Object.keys(byMonth).sort()
        const result: MonthlyData[] = months.map(m => {
          const [, mo] = m.split('-')
          return {
            month: m,
            label: MONTH_NAMES[parseInt(mo) - 1] + ' ' + m.split('-')[0],
            revenue: byMonth[m].revenue,
            orders: byMonth[m].orders,
            items: itemsByMonth[m] || 0,
            expenses: expByMonth[m] || 0,
          }
        })

        setMonthlyData(result)
      } catch (err) {
        console.error('Failed to fetch monthly trends:', err)
      }
    }

    fetchMonthlyTrends()
  }, [])

  // Fetch selected month details
  useEffect(() => {
    const fetchMonthDetails = async () => {
      setLoading(true)
      try {
        const startDate = selectedMonth + '-01'
        const endDate = selectedMonth + '-31'

        // Product breakdown
        const { data: items } = await supabase
          .from('order_items')
          .select('quantity, unit_price, subtotal, product_id, products!inner(name, category, image_url), order_id, orders!inner(created_at, status)')
          .gte('orders.created_at', startDate + 'T00:00:00')
          .lte('orders.created_at', endDate + 'T23:59:59')
          .neq('orders.status', 'cancelled')

        const prodMap: Record<string, ProductData> = {}
        items?.forEach((i: any) => {
          const name = i.products.name
          if (!prodMap[name]) {
            prodMap[name] = {
              name,
              category: i.products.category,
              quantity: 0,
              revenue: 0,
              image: PRODUCT_IMAGES[i.products.category] || '/images/products/round_neck_white_shirt_on_hanger.png',
            }
          }
          prodMap[name].quantity += Number(i.quantity)
          prodMap[name].revenue += Number(i.subtotal)
        })
        setProductData(Object.values(prodMap).sort((a, b) => b.revenue - a.revenue))

        // Payment breakdown
        const { data: payments } = await supabase
          .from('payments')
          .select('amount, payment_method, order_id, orders!inner(created_at, status)')
          .gte('orders.created_at', startDate + 'T00:00:00')
          .lte('orders.created_at', endDate + 'T23:59:59')
          .neq('orders.status', 'cancelled')

        const payMap: Record<string, PaymentData> = {}
        payments?.forEach((p: any) => {
          const m = p.payment_method
          if (!payMap[m]) payMap[m] = { method: m, amount: 0, count: 0 }
          payMap[m].amount += Number(p.amount)
          payMap[m].count++
        })
        setPaymentData(Object.values(payMap).sort((a, b) => b.amount - a.amount))

        // Expenses breakdown
        const { data: expenses } = await supabase
          .from('daily_expenses')
          .select('category, amount')
          .gte('expense_date', startDate)
          .lte('expense_date', endDate)

        const expMap: Record<string, number> = {}
        expenses?.forEach((e: any) => {
          const cat = e.category
          if (!expMap[cat]) expMap[cat] = 0
          expMap[cat] += Number(e.amount)
        })
        setExpenseData(
          Object.entries(expMap)
            .map(([category, amount]) => ({ category, amount }))
            .sort((a, b) => b.amount - a.amount)
        )

        // Daily breakdown for the month
        const { data: dailyOrders } = await supabase
          .from('orders')
          .select('total_amount, created_at')
          .gte('created_at', startDate + 'T00:00:00')
          .lte('created_at', endDate + 'T23:59:59')
          .neq('status', 'cancelled')

        const dayMap: Record<string, { revenue: number; orders: number }> = {}
        dailyOrders?.forEach((o: any) => {
          const d = o.created_at.substring(0, 10)
          if (!dayMap[d]) dayMap[d] = { revenue: 0, orders: 0 }
          dayMap[d].revenue += Number(o.total_amount)
          dayMap[d].orders++
        })
        setDailyDetails(
          Object.entries(dayMap)
            .map(([date, v]) => ({ date, ...v }))
            .sort((a, b) => a.date.localeCompare(b.date))
        )
      } catch (err) {
        console.error('Failed to fetch month details:', err)
      } finally {
        setLoading(false)
      }
    }

    fetchMonthDetails()
  }, [selectedMonth])

  // Derived metrics
  const currentMonthData = useMemo(() => monthlyData.find(m => m.month === selectedMonth), [monthlyData, selectedMonth])
  const prevMonthData = useMemo(() => {
    const idx = monthlyData.findIndex(m => m.month === selectedMonth)
    return idx > 0 ? monthlyData[idx - 1] : null
  }, [monthlyData, selectedMonth])

  const growthPct = useMemo(() => {
    if (!currentMonthData || !prevMonthData || prevMonthData.revenue === 0) return null
    return ((currentMonthData.revenue - prevMonthData.revenue) / prevMonthData.revenue * 100)
  }, [currentMonthData, prevMonthData])

  const totalExpenses = useMemo(() => expenseData.reduce((s, e) => s + e.amount, 0), [expenseData])
  const profit = useMemo(() => (currentMonthData?.revenue || 0) - totalExpenses, [currentMonthData, totalExpenses])
  const profitMargin = useMemo(() => {
    if (!currentMonthData || currentMonthData.revenue === 0) return 0
    return (profit / currentMonthData.revenue * 100)
  }, [profit, currentMonthData])

  // Forecast: simple 3-month moving average
  const forecast = useMemo(() => {
    if (monthlyData.length < 3) return null
    const last3 = monthlyData.slice(-3)
    return Math.round(last3.reduce((s, m) => s + m.revenue, 0) / 3)
  }, [monthlyData])

  const maxMonthlyRevenue = useMemo(() => Math.max(...monthlyData.map(m => m.revenue), 1), [monthlyData])
  const maxDailyRevenue = useMemo(() => Math.max(...dailyDetails.map(d => d.revenue), 1), [dailyDetails])
  const totalProductRevenue = useMemo(() => productData.reduce((s, p) => s + p.revenue, 0), [productData])
  const totalPaymentAmount = useMemo(() => paymentData.reduce((s, p) => s + p.amount, 0), [paymentData])

  const ytdRevenue = useMemo(() => monthlyData.reduce((s, m) => s + m.revenue, 0), [monthlyData])
  const ytdExpenses = useMemo(() => monthlyData.reduce((s, m) => s + m.expenses, 0), [monthlyData])
  const ytdOrders = useMemo(() => monthlyData.reduce((s, m) => s + m.orders, 0), [monthlyData])

  const handleExportPDF = () => { alert("PDF export feature coming soon!") }
  const handleExportExcel = () => { alert("Excel export feature coming soon!") }

  const monthOptions = monthlyData.map(m => ({ value: m.month, label: m.label }))

  const paymentMethodLabel = (m: string) => {
    const labels: Record<string, string> = { cash: 'Cash', mobile_money: 'Mobile Money', bank_transfer: 'Bank Transfer', card: 'Card' }
    return labels[m] || m
  }

  return (
    <>
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-3xl font-serif font-light text-[#2c2c2c] tracking-wide">Reports & Analytics</h1>
              <p className="text-[#8b8178] text-sm mt-1">Comprehensive business intelligence for Apex Shirts</p>
            </div>
            <div className="flex gap-2">
              <button onClick={handleExportPDF} className="btn-primary flex items-center gap-2 text-sm">
                <FileText size={16} /> PDF
              </button>
              <button onClick={handleExportExcel} className="px-4 py-2 bg-white border border-[#e8e2da] rounded-xl text-[#5a4a3a] text-sm font-semibold hover:bg-[#f0ebe3] transition-all flex items-center gap-2">
                <Download size={16} /> Excel
              </button>
            </div>
          </div>

          {/* YTD Summary Strip */}
          <div className="grid grid-cols-4 gap-3 mb-6">
            <div className="bg-gradient-to-br from-emerald-500 to-teal-600 rounded-2xl p-4 text-white">
              <p className="text-xs font-medium opacity-80">YTD Revenue</p>
              <p className="text-xl font-black mt-1">{formatPrice(ytdRevenue)}</p>
            </div>
            <div className="bg-gradient-to-br from-blue-500 to-indigo-600 rounded-2xl p-4 text-white">
              <p className="text-xs font-medium opacity-80">YTD Orders</p>
              <p className="text-xl font-black mt-1">{ytdOrders.toLocaleString()}</p>
            </div>
            <div className="bg-gradient-to-br from-amber-500 to-orange-600 rounded-2xl p-4 text-white">
              <p className="text-xs font-medium opacity-80">YTD Expenses</p>
              <p className="text-xl font-black mt-1">{formatPrice(ytdExpenses)}</p>
            </div>
            <div className="bg-gradient-to-br from-purple-500 to-pink-600 rounded-2xl p-4 text-white">
              <p className="text-xs font-medium opacity-80">YTD Profit</p>
              <p className="text-xl font-black mt-1">{formatPrice(ytdRevenue - ytdExpenses)}</p>
            </div>
          </div>

          {/* Month Selector + View Toggle */}
          <div className="flex flex-col md:flex-row gap-4 mb-6">
            <select
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              title="Select month"
              className="px-4 py-2.5 bg-white border border-[#e8e2da] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#8b6f47] focus:border-transparent text-sm font-medium"
            >
              {monthOptions.map(o => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
            <div className="flex gap-2">
              <button onClick={() => setViewMode('monthly')} className={`px-4 py-2.5 rounded-xl text-sm font-semibold transition-all ${viewMode === 'monthly' ? 'bg-[#2c2c2c] text-white shadow-lg' : 'bg-white text-[#5a4a3a] hover:bg-[#f0ebe3] border border-[#e8e2da]'}`}>
                <Calendar size={14} className="inline mr-1.5" /> Monthly Trends
              </button>
              <button onClick={() => setViewMode('daily')} className={`px-4 py-2.5 rounded-xl text-sm font-semibold transition-all ${viewMode === 'daily' ? 'bg-[#2c2c2c] text-white shadow-lg' : 'bg-white text-[#5a4a3a] hover:bg-[#f0ebe3] border border-[#e8e2da]'}`}>
                <BarChart3 size={14} className="inline mr-1.5" /> Daily Breakdown
              </button>
            </div>
          </div>

          {loading && <div className="text-center text-gray-400 text-sm py-4">Loading data...</div>}

          {/* Selected Month KPIs */}
          <div className="grid grid-cols-1 md:grid-cols-5 gap-4 mb-6">
            <div className="card-stat">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-emerald-100 rounded-xl flex items-center justify-center">
                  <DollarSign size={20} className="text-emerald-600" />
                </div>
                <div>
                  <p className="text-xl font-black text-gray-900">{formatPrice(currentMonthData?.revenue || 0)}</p>
                  <p className="text-xs text-gray-500">Revenue</p>
                </div>
              </div>
              {growthPct !== null && (
                <div className={`mt-2 flex items-center gap-1 text-xs font-semibold ${growthPct >= 0 ? 'text-emerald-600' : 'text-red-500'}`}>
                  {growthPct >= 0 ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}
                  {Math.abs(growthPct).toFixed(1)}% vs prev month
                </div>
              )}
            </div>
            <div className="card-stat">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-blue-100 rounded-xl flex items-center justify-center">
                  <ShoppingCart size={20} className="text-blue-600" />
                </div>
                <div>
                  <p className="text-xl font-black text-gray-900">{currentMonthData?.orders || 0}</p>
                  <p className="text-xs text-gray-500">Orders</p>
                </div>
              </div>
            </div>
            <div className="card-stat">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-purple-100 rounded-xl flex items-center justify-center">
                  <Package size={20} className="text-purple-600" />
                </div>
                <div>
                  <p className="text-xl font-black text-gray-900">{(currentMonthData?.items || 0).toLocaleString()}</p>
                  <p className="text-xs text-gray-500">Items Sold</p>
                </div>
              </div>
            </div>
            <div className="card-stat">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-red-100 rounded-xl flex items-center justify-center">
                  <TrendingDown size={20} className="text-red-500" />
                </div>
                <div>
                  <p className="text-xl font-black text-gray-900">{formatPrice(totalExpenses)}</p>
                  <p className="text-xs text-gray-500">Expenses</p>
                </div>
              </div>
            </div>
            <div className="card-stat">
              <div className="flex items-center gap-3">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${profit >= 0 ? 'bg-emerald-100' : 'bg-red-100'}`}>
                  <TrendingUp size={20} className={profit >= 0 ? 'text-emerald-600' : 'text-red-500'} />
                </div>
                <div>
                  <p className="text-xl font-black text-gray-900">{formatPrice(profit)}</p>
                  <p className="text-xs text-gray-500">Profit ({profitMargin.toFixed(1)}%)</p>
                </div>
              </div>
            </div>
          </div>

          {/* Monthly Revenue Trend Chart */}
          {viewMode === 'monthly' && (
            <div className="card p-6 mb-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-bold text-gray-900">Monthly Revenue Trend</h2>
                {forecast && (
                  <div className="text-sm text-[#8b6f47] font-semibold bg-[#f0ebe3] px-3 py-1 rounded-full">
                    Forecast: {formatPrice(forecast)}/month
                  </div>
                )}
              </div>
              <div className="flex items-end gap-1.5 h-48">
                {monthlyData.map((m) => {
                  const height = maxMonthlyRevenue > 0 ? (m.revenue / maxMonthlyRevenue * 100) : 0
                  const isSelected = m.month === selectedMonth
                  return (
                    <button
                      key={m.month}
                      onClick={() => setSelectedMonth(m.month)}
                      className="flex-1 flex flex-col items-center gap-1 group"
                    >
                      <span className="text-[10px] font-bold text-gray-500 opacity-0 group-hover:opacity-100 transition-opacity">
                        {formatPrice(m.revenue)}
                      </span>
                      <div
                        className={`w-full rounded-t-lg transition-all cursor-pointer ${
                          isSelected ? 'bg-[#8b6f47]' : 'bg-[#e8e2da] hover:bg-[#d4ccc0]'
                        }`}
                        style={{ height: `${Math.max(height, 2)}%` }}
                        title={`${m.label}: ${formatPrice(m.revenue)}`}
                      />
                      <span className={`text-[10px] font-semibold ${isSelected ? 'text-[#8b6f47]' : 'text-gray-400'}`}>
                        {MONTH_NAMES[parseInt(m.month.split('-')[1]) - 1]}
                      </span>
                    </button>
                  )
                })}
                {forecast && (
                  <div className="flex-1 flex flex-col items-center gap-1">
                    <span className="text-[10px] font-bold text-[#8b6f47] opacity-70">{formatPrice(forecast)}</span>
                    <div
                      className="w-full rounded-t-lg bg-[#8b6f47]/20 border-2 border-dashed border-[#8b6f47]/40"
                      style={{ height: `${Math.max(forecast / maxMonthlyRevenue * 100, 2)}%` }}
                      title={`Forecast: ${formatPrice(forecast)}`}
                    />
                    <span className="text-[10px] font-semibold text-[#8b6f47] opacity-60">Next</span>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Daily Breakdown Chart */}
          {viewMode === 'daily' && (
            <div className="card p-6 mb-6">
              <h2 className="text-lg font-bold text-gray-900 mb-4">
                Daily Revenue â€” {monthlyData.find(m => m.month === selectedMonth)?.label || selectedMonth}
              </h2>
              {dailyDetails.length === 0 ? (
                <p className="text-gray-400 text-sm py-8 text-center">No data for this period</p>
              ) : (
                <div className="flex items-end gap-0.5 h-40 overflow-x-auto">
                  {dailyDetails.map((d) => {
                    const height = maxDailyRevenue > 0 ? (d.revenue / maxDailyRevenue * 100) : 0
                    const dayNum = parseInt(d.date.split('-')[2])
                    return (
                      <div key={d.date} className="flex-1 min-w-[12px] flex flex-col items-center gap-0.5 group">
                        <span className="text-[8px] font-bold text-gray-500 opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
                          {formatPrice(d.revenue)}
                        </span>
                        <div
                          className="w-full rounded-t bg-[#8b6f47]/70 hover:bg-[#8b6f47] transition-colors cursor-default"
                          style={{ height: `${Math.max(height, 2)}%` }}
                          title={`${d.date}: ${formatPrice(d.revenue)} (${d.orders} orders)`}
                        />
                        <span className="text-[8px] text-gray-400 font-medium">{dayNum}</span>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
            {/* Product Revenue Breakdown */}
            <div className="card p-6">
              <h2 className="text-lg font-bold text-gray-900 mb-4">Sales by Product</h2>
              <div className="space-y-3">
                {productData.slice(0, 8).map((product, idx) => {
                  const pct = totalProductRevenue > 0 ? (product.revenue / totalProductRevenue * 100) : 0
                  return (
                    <div key={idx} className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-[#f0ebe3] rounded-xl flex items-center justify-center overflow-hidden p-1 flex-shrink-0">
                        <img src={product.image} alt={product.name} className="w-full h-full object-contain" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex justify-between items-center mb-0.5">
                          <p className="font-semibold text-sm text-gray-900 truncate">{product.name}</p>
                          <p className="font-bold text-sm text-emerald-600 ml-2">{formatPrice(product.revenue)}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <div className="flex-1 bg-gray-100 rounded-full h-1.5">
                            <div className="h-1.5 rounded-full bg-[#8b6f47] transition-all" style={{ width: `${pct}%` }} />
                          </div>
                          <span className="text-[10px] text-gray-500 font-medium w-16 text-right">{product.quantity.toLocaleString()} sold</span>
                        </div>
                      </div>
                    </div>
                  )
                })}
                {productData.length === 0 && <p className="text-gray-400 text-sm text-center py-4">No product data</p>}
              </div>
            </div>

            {/* Payment Methods */}
            <div className="card p-6">
              <h2 className="text-lg font-bold text-gray-900 mb-4">Payment Methods</h2>
              <div className="space-y-4">
                {paymentData.map((method) => {
                  const pct = totalPaymentAmount > 0 ? Math.round((method.amount / totalPaymentAmount) * 100) : 0
                  const colors: Record<string, string> = { cash: 'bg-emerald-500', mobile_money: 'bg-blue-500', bank_transfer: 'bg-purple-500', card: 'bg-amber-500' }
                  return (
                    <div key={method.method}>
                      <div className="flex justify-between items-center mb-1.5">
                        <span className="text-sm font-semibold text-gray-700">{paymentMethodLabel(method.method)}</span>
                        <span className="text-sm font-bold text-gray-900">{formatPrice(method.amount)} ({pct}%)</span>
                      </div>
                      <div className="w-full bg-gray-100 rounded-full h-2.5">
                        <div className={`h-2.5 rounded-full ${colors[method.method] || 'bg-gray-500'} transition-all`} style={{ width: `${pct}%` }} />
                      </div>
                      <p className="text-[10px] text-gray-400 mt-0.5">{method.count} transactions</p>
                    </div>
                  )
                })}
                {paymentData.length === 0 && <p className="text-gray-400 text-sm text-center py-4">No payment data</p>}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
            {/* Expense Breakdown */}
            <div className="card p-6">
              <h2 className="text-lg font-bold text-gray-900 mb-1">Expense Breakdown</h2>
              <p className="text-xs text-gray-400 mb-4">Total: {formatPrice(totalExpenses)}</p>
              <div className="space-y-2">
                {expenseData.slice(0, 10).map((exp, idx) => {
                  const pct = totalExpenses > 0 ? (exp.amount / totalExpenses * 100) : 0
                  return (
                    <div key={idx} className="flex items-center gap-3">
                      <span className="w-28 text-xs font-medium text-gray-600 capitalize truncate">{exp.category}</span>
                      <div className="flex-1 bg-gray-100 rounded-full h-2">
                        <div className="h-2 rounded-full bg-red-400 transition-all" style={{ width: `${pct}%` }} />
                      </div>
                      <span className="text-xs font-bold text-gray-700 w-16 text-right">{formatPrice(exp.amount)}</span>
                    </div>
                  )
                })}
                {expenseData.length === 0 && <p className="text-gray-400 text-sm text-center py-4">No expense data</p>}
              </div>
            </div>

            {/* Profit & Expense Summary */}
            <div className="card p-6">
              <h2 className="text-lg font-bold text-gray-900 mb-4">Profit & Loss Summary</h2>
              <div className="space-y-4">
                <div className="flex justify-between items-center p-3 bg-emerald-50 rounded-xl">
                  <span className="text-sm font-medium text-emerald-800">Revenue</span>
                  <span className="text-lg font-black text-emerald-700">{formatPrice(currentMonthData?.revenue || 0)}</span>
                </div>
                <div className="flex justify-between items-center p-3 bg-red-50 rounded-xl">
                  <span className="text-sm font-medium text-red-800">Expenses</span>
                  <span className="text-lg font-black text-red-600">- {formatPrice(totalExpenses)}</span>
                </div>
                <div className="border-t-2 border-dashed border-gray-200 pt-3">
                  <div className={`flex justify-between items-center p-3 rounded-xl ${profit >= 0 ? 'bg-[#f0ebe3]' : 'bg-red-100'}`}>
                    <span className="text-sm font-bold text-gray-900">Net Profit</span>
                    <span className={`text-xl font-black ${profit >= 0 ? 'text-[#8b6f47]' : 'text-red-600'}`}>{formatPrice(profit)}</span>
                  </div>
                </div>
                <div className="text-center">
                  <span className={`text-3xl font-black ${profitMargin >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                    {profitMargin.toFixed(1)}%
                  </span>
                  <p className="text-xs text-gray-500 mt-1">Profit Margin</p>
                </div>

                {prevMonthData && currentMonthData && (
                  <div className="mt-4 p-3 bg-gray-50 rounded-xl">
                    <p className="text-xs font-semibold text-gray-500 mb-2">vs Previous Month</p>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <p className="text-[10px] text-gray-400">Revenue Change</p>
                        <p className={`text-sm font-bold ${currentMonthData.revenue >= prevMonthData.revenue ? 'text-emerald-600' : 'text-red-500'}`}>
                          {currentMonthData.revenue >= prevMonthData.revenue ? '+' : ''}{formatPrice(currentMonthData.revenue - prevMonthData.revenue)}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] text-gray-400">Order Change</p>
                        <p className={`text-sm font-bold ${currentMonthData.orders >= prevMonthData.orders ? 'text-emerald-600' : 'text-red-500'}`}>
                          {currentMonthData.orders >= prevMonthData.orders ? '+' : ''}{currentMonthData.orders - prevMonthData.orders} orders
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Best & Worst Performers */}
          {productData.length > 0 && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
              <div className="card p-6 border-l-4 border-emerald-500">
                <h2 className="text-sm font-bold text-emerald-700 mb-3">Best Performer</h2>
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 bg-emerald-50 rounded-2xl flex items-center justify-center overflow-hidden p-2">
                    <img src={productData[0].image} alt={productData[0].name} className="w-full h-full object-contain" />
                  </div>
                  <div>
                    <p className="font-bold text-gray-900">{productData[0].name}</p>
                    <p className="text-sm text-gray-500">{productData[0].quantity.toLocaleString()} units &middot; {formatPrice(productData[0].revenue)}</p>
                  </div>
                </div>
              </div>
              {productData.length > 1 && (
                <div className="card p-6 border-l-4 border-amber-500">
                  <h2 className="text-sm font-bold text-amber-700 mb-3">Lowest Performer</h2>
                  <div className="flex items-center gap-4">
                    <div className="w-14 h-14 bg-amber-50 rounded-2xl flex items-center justify-center overflow-hidden p-2">
                      <img src={productData[productData.length - 1].image} alt={productData[productData.length - 1].name} className="w-full h-full object-contain" />
                    </div>
                    <div>
                      <p className="font-bold text-gray-900">{productData[productData.length - 1].name}</p>
                      <p className="text-sm text-gray-500">{productData[productData.length - 1].quantity.toLocaleString()} units &middot; {formatPrice(productData[productData.length - 1].revenue)}</p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
    </>
  )
}
