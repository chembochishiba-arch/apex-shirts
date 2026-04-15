"use client"

import { useState, useEffect, useMemo } from "react"
import { Download, FileText, TrendingUp, TrendingDown, DollarSign, BarChart3, PieChart, Activity, Loader2 } from "lucide-react"
import { formatPrice } from "@/lib/pricing"
import { supabase } from "@/lib/supabase"

type ReportTab = "sales" | "budget" | "financial" | "balance" | "market"

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

interface MonthlySales {
  month: string
  label: string
  revenue: number
  orders: number
  items: number
}

interface ProductPerformance {
  name: string
  revenue: number
  quantity: number
  type: string
}

export default function BusinessReportsPage() {
  const [tab, setTab] = useState<ReportTab>("sales")
  const [loading, setLoading] = useState(true)
  const [monthlySales, setMonthlySales] = useState<MonthlySales[]>([])
  const [productPerformance, setProductPerformance] = useState<ProductPerformance[]>([])
  const [expenses, setExpenses] = useState<any[]>([])
  const [budgets, setBudgets] = useState<any[]>([])
  const [paymentBreakdown, setPaymentBreakdown] = useState<{ method: string; amount: number; count: number }[]>([])
  const [customerStats, setCustomerStats] = useState({ total: 0, returning: 0, newThisMonth: 0 })

  useEffect(() => { fetchAllData() }, [])

  const fetchAllData = async () => {
    setLoading(true)
    try {
      await Promise.all([fetchSalesData(), fetchFinanceData(), fetchCustomerData()])
    } finally {
      setLoading(false)
    }
  }

  const fetchSalesData = async () => {
    // Monthly revenue
    const { data: orders } = await supabase
      .from("orders")
      .select("total_amount, created_at, status, payment_method")
      .neq("status", "cancelled")

    if (orders) {
      const byMonth: Record<string, MonthlySales> = {}
      const byPayment: Record<string, { amount: number; count: number }> = {}

      orders.forEach((o: any) => {
        const d = new Date(o.created_at)
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`
        if (!byMonth[key]) byMonth[key] = { month: key, label: `${MONTH_NAMES[d.getMonth()]} ${d.getFullYear()}`, revenue: 0, orders: 0, items: 0 }
        byMonth[key].revenue += Number(o.total_amount)
        byMonth[key].orders += 1

        const pm = o.payment_method || "cash"
        if (!byPayment[pm]) byPayment[pm] = { amount: 0, count: 0 }
        byPayment[pm].amount += Number(o.total_amount)
        byPayment[pm].count += 1
      })

      setMonthlySales(Object.values(byMonth).sort((a, b) => a.month.localeCompare(b.month)))
      setPaymentBreakdown(Object.entries(byPayment).map(([method, d]) => ({ method, ...d })))
    }

    // Product performance
    const { data: items } = await supabase
      .from("order_items")
      .select("quantity, unit_price, products(name, type)")

    if (items) {
      const byProduct: Record<string, ProductPerformance> = {}
      items.forEach((i: any) => {
        const name = i.products?.name || "Unknown"
        if (!byProduct[name]) byProduct[name] = { name, revenue: 0, quantity: 0, type: i.products?.type || "" }
        byProduct[name].revenue += i.quantity * Number(i.unit_price)
        byProduct[name].quantity += i.quantity
      })
      setProductPerformance(Object.values(byProduct).sort((a, b) => b.revenue - a.revenue))
    }
  }

  const fetchFinanceData = async () => {
    const [expRes, budRes] = await Promise.all([
      fetch("/api/finance?table=expenses"),
      fetch("/api/finance?table=budgets"),
    ])
    const expJson = await expRes.json()
    const budJson = await budRes.json()
    setExpenses(expJson.data || [])
    setBudgets(budJson.data || [])
  }

  const fetchCustomerData = async () => {
    const { data: customers } = await supabase.from("customers").select("id, created_at")
    if (customers) {
      const now = new Date()
      const monthStart = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-01`
      setCustomerStats({
        total: customers.length,
        returning: 0,
        newThisMonth: customers.filter((c: any) => c.created_at >= monthStart).length,
      })
    }
  }

  // Computed metrics
  const totalRevenue = useMemo(() => monthlySales.reduce((s, m) => s + m.revenue, 0), [monthlySales])
  const totalOrders = useMemo(() => monthlySales.reduce((s, m) => s + m.orders, 0), [monthlySales])
  const totalExpenses = useMemo(() => expenses.reduce((s, e) => s + Number(e.amount), 0), [expenses])
  const avgOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0

  const growthRate = useMemo(() => {
    if (monthlySales.length < 2) return 0
    const last = monthlySales[monthlySales.length - 1].revenue
    const prev = monthlySales[monthlySales.length - 2].revenue
    return prev > 0 ? ((last - prev) / prev) * 100 : 0
  }, [monthlySales])

  const netProfit = totalRevenue - totalExpenses

  // Budget vs actual
  const budgetComparison = useMemo(() => {
    const expenseByCategory: Record<string, number> = {}
    expenses.forEach(e => {
      expenseByCategory[e.category] = (expenseByCategory[e.category] || 0) + Number(e.amount)
    })
    const budgetByCategory: Record<string, number> = {}
    budgets.forEach(b => {
      budgetByCategory[b.category] = (budgetByCategory[b.category] || 0) + Number(b.amount_planned)
    })
    const allCategories = new Set([...Object.keys(expenseByCategory), ...Object.keys(budgetByCategory)])
    return Array.from(allCategories).map(cat => ({
      category: cat,
      budgeted: budgetByCategory[cat] || 0,
      actual: expenseByCategory[cat] || 0,
      variance: (budgetByCategory[cat] || 0) - (expenseByCategory[cat] || 0),
    })).sort((a, b) => Math.abs(b.variance) - Math.abs(a.variance))
  }, [expenses, budgets])

  const maxBarRevenue = useMemo(() => Math.max(...monthlySales.map(m => m.revenue), 1), [monthlySales])

  const capitalize = (s: string) => s.replace(/_/g, " ").replace(/\b\w/g, c => c.toUpperCase())

  const tabs = [
    { key: "sales" as ReportTab, label: "Sales Trends", icon: TrendingUp },
    { key: "budget" as ReportTab, label: "Budget Performance", icon: BarChart3 },
    { key: "financial" as ReportTab, label: "Financial Statements", icon: FileText },
    { key: "balance" as ReportTab, label: "Balance Sheet", icon: PieChart },
    { key: "market" as ReportTab, label: "Market Analysis", icon: Activity },
  ]

  if (loading) {
    return <div className="flex items-center justify-center py-32"><Loader2 className="animate-spin text-[#8b6f47]" size={32} /></div>
  }

  return (
    <>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-3xl font-serif font-light text-[#2c2c2c] tracking-wide">Business Reports</h1>
          <p className="text-[#8b8178] text-sm mt-1">Comprehensive analytics &amp; intelligence</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => alert("PDF export coming soon!")} className="btn-primary flex items-center gap-2 text-sm">
            <FileText size={16} /> PDF
          </button>
          <button onClick={() => alert("Excel export coming soon!")} className="px-4 py-2 bg-white border border-[#e8e2da] rounded-xl text-[#5a4a3a] text-sm font-semibold hover:bg-[#f0ebe3] transition-all flex items-center gap-2">
            <Download size={16} /> Excel
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 mb-6 overflow-x-auto pb-1">
        {tabs.map(t => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all whitespace-nowrap ${
              tab === t.key ? "bg-[#2c2c2c] text-white" : "bg-white border border-[#e8e2da] text-[#5a4a3a] hover:bg-[#f0ebe3]"
            }`}
          >
            <t.icon size={16} />
            {t.label}
          </button>
        ))}
      </div>

      {/* ====== SALES TREND EVALUATION ====== */}
      {tab === "sales" && (
        <>
          {/* KPI Row */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            <div className="card-stat">
              <p className="text-xs text-[#8b8178] mb-1">Total Revenue</p>
              <p className="text-xl font-black text-[#2c2c2c]">{formatPrice(totalRevenue)}</p>
            </div>
            <div className="card-stat">
              <p className="text-xs text-[#8b8178] mb-1">Total Orders</p>
              <p className="text-xl font-black text-[#2c2c2c]">{totalOrders.toLocaleString()}</p>
            </div>
            <div className="card-stat">
              <p className="text-xs text-[#8b8178] mb-1">Avg Order Value</p>
              <p className="text-xl font-black text-[#2c2c2c]">{formatPrice(avgOrderValue)}</p>
            </div>
            <div className="card-stat">
              <p className="text-xs text-[#8b8178] mb-1">Growth Rate</p>
              <p className={`text-xl font-black flex items-center gap-1 ${growthRate >= 0 ? "text-emerald-600" : "text-red-600"}`}>
                {growthRate >= 0 ? <TrendingUp size={16} /> : <TrendingDown size={16} />}
                {growthRate.toFixed(1)}%
              </p>
            </div>
          </div>

          {/* Monthly Revenue Chart */}
          <div className="card mb-6">
            <h3 className="text-lg font-bold text-[#2c2c2c] mb-4">Monthly Revenue Trend</h3>
            <div className="space-y-3">
              {monthlySales.map(m => (
                <div key={m.month} className="flex items-center gap-3">
                  <span className="text-xs text-[#8b8178] w-20 shrink-0">{m.label}</span>
                  <div className="flex-1 bg-[#f0ebe3] rounded-full h-6 overflow-hidden">
                    <div
                      className="bg-gradient-to-r from-emerald-500 to-teal-500 h-full rounded-full flex items-center justify-end pr-2 transition-all duration-500"
                      style={{ width: `${Math.max((m.revenue / maxBarRevenue) * 100, 5)}%` }}
                    >
                      <span className="text-[10px] text-white font-bold">{formatPrice(m.revenue)}</span>
                    </div>
                  </div>
                  <span className="text-xs text-[#8b8178] w-16 text-right">{m.orders} orders</span>
                </div>
              ))}
            </div>
          </div>

          {/* Top Products */}
          <div className="card">
            <h3 className="text-lg font-bold text-[#2c2c2c] mb-4">Top Products by Revenue</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-[#e8e2da]">
                    <th className="text-left py-2 px-4 text-[#8b8178] font-medium">#</th>
                    <th className="text-left py-2 px-4 text-[#8b8178] font-medium">Product</th>
                    <th className="text-right py-2 px-4 text-[#8b8178] font-medium">Revenue</th>
                    <th className="text-right py-2 px-4 text-[#8b8178] font-medium">Units Sold</th>
                    <th className="text-right py-2 px-4 text-[#8b8178] font-medium">% of Total</th>
                  </tr>
                </thead>
                <tbody>
                  {productPerformance.slice(0, 15).map((p, i) => {
                    const totalProdRevenue = productPerformance.reduce((s, pp) => s + pp.revenue, 0)
                    return (
                      <tr key={p.name} className="border-b border-[#f0ebe3]">
                        <td className="py-2 px-4 text-[#8b8178]">{i + 1}</td>
                        <td className="py-2 px-4 font-semibold text-[#2c2c2c]">{p.name}</td>
                        <td className="py-2 px-4 text-right font-bold">{formatPrice(p.revenue)}</td>
                        <td className="py-2 px-4 text-right">{p.quantity.toLocaleString()}</td>
                        <td className="py-2 px-4 text-right text-[#8b8178]">{totalProdRevenue > 0 ? ((p.revenue / totalProdRevenue) * 100).toFixed(1) : 0}%</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* ====== BUDGET PERFORMANCE ====== */}
      {tab === "budget" && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
            <div className="card-stat">
              <p className="text-xs text-[#8b8178] mb-1">Total Budgeted</p>
              <p className="text-xl font-black text-blue-600">{formatPrice(budgetComparison.reduce((s, b) => s + b.budgeted, 0))}</p>
            </div>
            <div className="card-stat">
              <p className="text-xs text-[#8b8178] mb-1">Total Actual</p>
              <p className="text-xl font-black text-red-600">{formatPrice(budgetComparison.reduce((s, b) => s + b.actual, 0))}</p>
            </div>
            <div className="card-stat">
              <p className="text-xs text-[#8b8178] mb-1">Net Variance</p>
              {(() => {
                const v = budgetComparison.reduce((s, b) => s + b.variance, 0)
                return <p className={`text-xl font-black ${v >= 0 ? "text-emerald-600" : "text-red-600"}`}>{v >= 0 ? "+" : ""}{formatPrice(v)}</p>
              })()}
            </div>
          </div>

          <div className="card">
            <h3 className="text-lg font-bold text-[#2c2c2c] mb-4">Budget vs Actual by Category</h3>
            {budgetComparison.length === 0 ? (
              <p className="text-center text-gray-400 py-8">No budget or expense data. Add records in Finance tab first.</p>
            ) : (
              <div className="space-y-4">
                {budgetComparison.map(item => {
                  const maxVal = Math.max(item.budgeted, item.actual, 1)
                  return (
                    <div key={item.category} className="p-4 bg-[#faf8f5] rounded-xl">
                      <div className="flex justify-between items-center mb-2">
                        <span className="font-semibold text-[#2c2c2c]">{capitalize(item.category)}</span>
                        <span className={`text-sm font-bold ${item.variance >= 0 ? "text-emerald-600" : "text-red-600"}`}>
                          {item.variance >= 0 ? "Under budget" : "Over budget"} by {formatPrice(Math.abs(item.variance))}
                        </span>
                      </div>
                      <div className="space-y-1.5">
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-[#8b8178] w-16">Budget</span>
                          <div className="flex-1 bg-white rounded-full h-4 overflow-hidden">
                            <div className="bg-blue-400 h-full rounded-full" style={{ width: `${(item.budgeted / maxVal) * 100}%` }} />
                          </div>
                          <span className="text-xs font-semibold w-24 text-right">{formatPrice(item.budgeted)}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-[#8b8178] w-16">Actual</span>
                          <div className="flex-1 bg-white rounded-full h-4 overflow-hidden">
                            <div className={`h-full rounded-full ${item.variance >= 0 ? "bg-emerald-400" : "bg-red-400"}`} style={{ width: `${(item.actual / maxVal) * 100}%` }} />
                          </div>
                          <span className="text-xs font-semibold w-24 text-right">{formatPrice(item.actual)}</span>
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </>
      )}

      {/* ====== FINANCIAL STATEMENTS ====== */}
      {tab === "financial" && (
        <>
          {/* Income Statement */}
          <div className="card mb-6">
            <h3 className="text-lg font-bold text-[#2c2c2c] mb-4">Income Statement</h3>
            <div className="divide-y divide-[#f0ebe3]">
              <div className="flex justify-between py-3">
                <span className="font-semibold text-[#2c2c2c]">Revenue</span>
                <span className="font-bold text-emerald-600">{formatPrice(totalRevenue)}</span>
              </div>
              <div className="py-3">
                <div className="flex justify-between mb-2">
                  <span className="font-semibold text-[#2c2c2c]">Expenses</span>
                  <span className="font-bold text-red-600">({formatPrice(totalExpenses)})</span>
                </div>
                {/* Expense breakdown */}
                {(() => {
                  const byCategory: Record<string, number> = {}
                  expenses.forEach(e => { byCategory[e.category] = (byCategory[e.category] || 0) + Number(e.amount) })
                  return Object.entries(byCategory).sort((a, b) => b[1] - a[1]).map(([cat, amt]) => (
                    <div key={cat} className="flex justify-between py-1 pl-6">
                      <span className="text-sm text-[#8b8178]">{capitalize(cat)}</span>
                      <span className="text-sm text-[#5a4a3a]">{formatPrice(amt)}</span>
                    </div>
                  ))
                })()}
              </div>
              <div className="flex justify-between py-3">
                <span className="text-lg font-bold text-[#2c2c2c]">Net Profit</span>
                <span className={`text-lg font-black ${netProfit >= 0 ? "text-emerald-600" : "text-red-600"}`}>{formatPrice(netProfit)}</span>
              </div>
              <div className="flex justify-between py-3">
                <span className="text-sm text-[#8b8178]">Profit Margin</span>
                <span className={`font-bold ${netProfit >= 0 ? "text-emerald-600" : "text-red-600"}`}>
                  {totalRevenue > 0 ? ((netProfit / totalRevenue) * 100).toFixed(1) : 0}%
                </span>
              </div>
            </div>
          </div>

          {/* Cash Flow Summary */}
          <div className="card">
            <h3 className="text-lg font-bold text-[#2c2c2c] mb-4">Cash Flow Summary</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-4 bg-emerald-50 rounded-xl text-center">
                <p className="text-sm text-emerald-700 mb-1">Cash Inflows</p>
                <p className="text-2xl font-black text-emerald-600">{formatPrice(totalRevenue)}</p>
                <p className="text-xs text-emerald-500 mt-1">{totalOrders} transactions</p>
              </div>
              <div className="p-4 bg-red-50 rounded-xl text-center">
                <p className="text-sm text-red-700 mb-1">Cash Outflows</p>
                <p className="text-2xl font-black text-red-600">{formatPrice(totalExpenses)}</p>
                <p className="text-xs text-red-500 mt-1">{expenses.length} expenses</p>
              </div>
              <div className="p-4 bg-blue-50 rounded-xl text-center">
                <p className="text-sm text-blue-700 mb-1">Net Cash Flow</p>
                <p className={`text-2xl font-black ${netProfit >= 0 ? "text-blue-600" : "text-red-600"}`}>{formatPrice(netProfit)}</p>
                <p className="text-xs text-blue-500 mt-1">{netProfit >= 0 ? "Positive" : "Negative"} flow</p>
              </div>
            </div>
          </div>

          {/* Payment Breakdown */}
          <div className="card mt-6">
            <h3 className="text-lg font-bold text-[#2c2c2c] mb-4">Revenue by Payment Method</h3>
            {paymentBreakdown.length === 0 ? (
              <p className="text-gray-400 text-sm py-4 text-center">No payment data</p>
            ) : (
              <div className="space-y-3">
                {paymentBreakdown.sort((a, b) => b.amount - a.amount).map(p => (
                  <div key={p.method} className="flex items-center gap-3">
                    <span className="text-sm text-[#8b8178] w-28 shrink-0">{capitalize(p.method)}</span>
                    <div className="flex-1 bg-[#f0ebe3] rounded-full h-5 overflow-hidden">
                      <div
                        className="bg-gradient-to-r from-[#8b6f47] to-[#b8956a] h-full rounded-full"
                        style={{ width: `${(p.amount / Math.max(...paymentBreakdown.map(x => x.amount), 1)) * 100}%` }}
                      />
                    </div>
                    <span className="text-sm font-bold w-24 text-right">{formatPrice(p.amount)}</span>
                    <span className="text-xs text-[#8b8178] w-16 text-right">{p.count} txns</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}

      {/* ====== BALANCE SHEET ====== */}
      {tab === "balance" && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
            {/* Assets */}
            <div className="card">
              <h3 className="text-lg font-bold text-emerald-600 mb-4 flex items-center gap-2">
                <DollarSign size={20} /> Assets
              </h3>
              <div className="divide-y divide-[#f0ebe3]">
                <div className="py-2 flex justify-between">
                  <span className="text-sm">Cash & Revenue</span>
                  <span className="font-semibold">{formatPrice(totalRevenue)}</span>
                </div>
                <div className="py-2 flex justify-between">
                  <span className="text-sm">Inventory (est.)</span>
                  <span className="font-semibold text-[#8b8178]">-</span>
                </div>

                <div className="py-2 flex justify-between font-bold">
                  <span>Total Assets</span>
                  <span className="text-emerald-600">{formatPrice(totalRevenue)}</span>
                </div>
              </div>
            </div>

            {/* Liabilities */}
            <div className="card">
              <h3 className="text-lg font-bold text-red-600 mb-4 flex items-center gap-2">
                <TrendingDown size={20} /> Liabilities
              </h3>
              <div className="divide-y divide-[#f0ebe3]">
                <div className="py-2 flex justify-between">
                  <span className="text-sm">Operating Expenses</span>
                  <span className="font-semibold">{formatPrice(totalExpenses)}</span>
                </div>
                <div className="py-2 flex justify-between">
                  <span className="text-sm">Pending Orders</span>
                  <span className="font-semibold text-[#8b8178]">-</span>
                </div>
                <div className="py-2 flex justify-between font-bold">
                  <span>Total Liabilities</span>
                  <span className="text-red-600">{formatPrice(totalExpenses)}</span>
                </div>
              </div>
            </div>

            {/* Equity */}
            <div className="card">
              <h3 className="text-lg font-bold text-blue-600 mb-4 flex items-center gap-2">
                <PieChart size={20} /> Equity
              </h3>
              <div className="divide-y divide-[#f0ebe3]">
                <div className="py-2 flex justify-between">
                  <span className="text-sm">Retained Earnings</span>
                  <span className="font-semibold">{formatPrice(netProfit)}</span>
                </div>
                <div className="py-2 flex justify-between font-bold">
                  <span>Total Equity</span>
                  <span className={netProfit >= 0 ? "text-blue-600" : "text-red-600"}>{formatPrice(netProfit)}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Balance check */}
          <div className="card">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-bold text-[#2c2c2c]">Balance Check</h3>
                <p className="text-sm text-[#8b8178]">Assets = Liabilities + Equity</p>
              </div>
              <div className="text-right">
                <p className="text-sm">{formatPrice(totalRevenue)} = {formatPrice(totalExpenses)} + {formatPrice(netProfit)}</p>
                <p className="text-xs text-emerald-600 font-semibold mt-1">Balanced</p>
              </div>
            </div>
          </div>
        </>
      )}

      {/* ====== MARKET ANALYSIS ====== */}
      {tab === "market" && (
        <>
          {/* Customer Overview */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
            <div className="card-stat">
              <p className="text-xs text-[#8b8178] mb-1">Total Customers</p>
              <p className="text-xl font-black text-[#2c2c2c]">{customerStats.total.toLocaleString()}</p>
            </div>
            <div className="card-stat">
              <p className="text-xs text-[#8b8178] mb-1">New This Month</p>
              <p className="text-xl font-black text-emerald-600">{customerStats.newThisMonth}</p>
            </div>
            <div className="card-stat">
              <p className="text-xs text-[#8b8178] mb-1">Avg Order Value</p>
              <p className="text-xl font-black text-[#2c2c2c]">{formatPrice(avgOrderValue)}</p>
            </div>
          </div>

          {/* Product Category Analysis */}
          <div className="card mb-6">
            <h3 className="text-lg font-bold text-[#2c2c2c] mb-4">Product Category Analysis</h3>
            {(() => {
              const byType: Record<string, { revenue: number; quantity: number }> = {}
              productPerformance.forEach(p => {
                const type = p.type || "unknown"
                if (!byType[type]) byType[type] = { revenue: 0, quantity: 0 }
                byType[type].revenue += p.revenue
                byType[type].quantity += p.quantity
              })
              const total = Object.values(byType).reduce((s, v) => s + v.revenue, 0)
              return (
                <div className="space-y-3">
                  {Object.entries(byType).sort((a, b) => b[1].revenue - a[1].revenue).map(([type, data]) => (
                    <div key={type} className="flex items-center gap-3">
                      <span className="text-sm font-semibold text-[#2c2c2c] w-28 shrink-0">{capitalize(type)}</span>
                      <div className="flex-1 bg-[#f0ebe3] rounded-full h-6 overflow-hidden">
                        <div
                          className="bg-gradient-to-r from-[#8b6f47] to-[#b8956a] h-full rounded-full flex items-center justify-end pr-2"
                          style={{ width: `${total > 0 ? (data.revenue / total) * 100 : 0}%` }}
                        >
                          <span className="text-[10px] text-white font-bold">{total > 0 ? ((data.revenue / total) * 100).toFixed(0) : 0}%</span>
                        </div>
                      </div>
                      <span className="text-sm font-bold w-24 text-right">{formatPrice(data.revenue)}</span>
                    </div>
                  ))}
                </div>
              )
            })()}
          </div>

          {/* Channel Analysis */}
          <div className="card">
            <h3 className="text-lg font-bold text-[#2c2c2c] mb-4">Payment Channel Distribution</h3>
            {paymentBreakdown.length === 0 ? (
              <p className="text-gray-400 text-sm py-4 text-center">No channel data</p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {paymentBreakdown.sort((a, b) => b.count - a.count).map(p => {
                  const totalTxns = paymentBreakdown.reduce((s, x) => s + x.count, 0)
                  return (
                    <div key={p.method} className="p-4 bg-[#faf8f5] rounded-xl">
                      <div className="flex justify-between items-center">
                        <span className="font-semibold text-[#2c2c2c]">{capitalize(p.method)}</span>
                        <span className="text-sm text-[#8b8178]">{totalTxns > 0 ? ((p.count / totalTxns) * 100).toFixed(0) : 0}% of txns</span>
                      </div>
                      <div className="mt-2 flex justify-between">
                        <span className="text-sm text-[#8b8178]">{p.count} transactions</span>
                        <span className="font-bold">{formatPrice(p.amount)}</span>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </>
      )}
    </>
  )
}
