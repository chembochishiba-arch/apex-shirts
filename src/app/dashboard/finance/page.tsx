"use client"

import { useState, useEffect, useMemo } from "react"
import { Plus, Trash2, Edit2, Loader2, DollarSign, TrendingUp, PiggyBank, ShoppingBag } from "lucide-react"
import { formatPrice } from "@/lib/pricing"

type Tab = "expenses" | "budgets" | "forecasts" | "acquisitions"

const EXPENSE_CATEGORIES = ["rent", "utilities", "salaries", "materials", "marketing", "transport", "maintenance", "equipment", "other"] as const
const ACQUISITION_CATEGORIES = ["equipment", "materials", "property", "vehicle", "technology", "other"] as const
const ACQUISITION_STATUSES = ["planned", "approved", "purchased", "delivered", "cancelled"] as const
const FORECAST_TYPES = ["revenue", "expense", "growth", "profit"] as const
const PAYMENT_METHODS = ["cash", "bank_transfer", "mobile_money", "card"] as const

const capitalize = (s: string) => s.replace(/_/g, " ").replace(/\b\w/g, c => c.toUpperCase())

export default function FinancePage() {
  const [tab, setTab] = useState<Tab>("expenses")
  const [data, setData] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [editingItem, setEditingItem] = useState<any>(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState("")
  const [filterPeriod, setFilterPeriod] = useState(() => new Date().toISOString().slice(0, 7))

  const [form, setForm] = useState<Record<string, string>>({})

  useEffect(() => { fetchData() }, [tab, filterPeriod])

  const fetchData = async () => {
    try {
      setLoading(true)
      const params = new URLSearchParams({ table: tab, period: filterPeriod })
      const res = await fetch(`/api/finance?${params}`)
      const json = await res.json()
      setData(json.data || [])
    } catch {
      console.error("Failed to fetch", tab)
    } finally {
      setLoading(false)
    }
  }

  const totalAmount = useMemo(() => {
    return data.reduce((sum, item) => {
      const amt = Number(item.amount || item.amount_planned || item.amount_projected || 0)
      return sum + amt
    }, 0)
  }, [data])

  const openCreate = () => {
    setEditingItem(null)
    setError("")
    if (tab === "expenses") setForm({ category: "other", description: "", amount: "", expense_date: new Date().toISOString().slice(0, 10), payment_method: "cash", receipt_reference: "" })
    if (tab === "budgets") setForm({ category: "other", amount_planned: "", period: filterPeriod, notes: "" })
    if (tab === "forecasts") setForm({ type: "revenue", amount_projected: "", period: filterPeriod, assumptions: "" })
    if (tab === "acquisitions") setForm({ item_name: "", description: "", vendor: "", amount: "", date_acquired: "", status: "planned", category: "equipment", notes: "" })
    setShowModal(true)
  }

  const openEdit = (item: any) => {
    setEditingItem(item)
    setError("")
    const f: Record<string, string> = {}
    Object.keys(item).forEach(k => {
      if (!["id", "created_at", "updated_at", "created_by", "outlet_id"].includes(k)) {
        f[k] = item[k]?.toString() || ""
      }
    })
    setForm(f)
    setShowModal(true)
  }

  const handleSave = async () => {
    setError("")
    setSaving(true)
    try {
      const body = editingItem ? { id: editingItem.id, ...form } : { ...form }
      const method = editingItem ? "PATCH" : "POST"
      const res = await fetch(`/api/finance?table=${tab}`, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error || "Save failed")
      setShowModal(false)
      fetchData()
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "An error occurred")
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this record?")) return
    try {
      await fetch(`/api/finance?table=${tab}&id=${id}`, { method: "DELETE" })
      fetchData()
    } catch {
      alert("Delete failed")
    }
  }

  const tabs = [
    { key: "expenses" as Tab, label: "Expenses", icon: DollarSign, color: "text-red-600 bg-red-100" },
    { key: "budgets" as Tab, label: "Budgets", icon: PiggyBank, color: "text-blue-600 bg-blue-100" },
    { key: "forecasts" as Tab, label: "Forecasts", icon: TrendingUp, color: "text-emerald-600 bg-emerald-100" },
    { key: "acquisitions" as Tab, label: "Acquisitions", icon: ShoppingBag, color: "text-purple-600 bg-purple-100" },
  ]

  const getStatusBadge = (status: string) => {
    const colors: Record<string, string> = {
      planned: "bg-gray-100 text-gray-700",
      approved: "bg-blue-100 text-blue-700",
      purchased: "bg-amber-100 text-amber-700",
      delivered: "bg-emerald-100 text-emerald-700",
      cancelled: "bg-red-100 text-red-700",
    }
    return colors[status] || "bg-gray-100 text-gray-700"
  }

  const renderFormFields = () => {
    if (tab === "expenses") return (
      <div className="space-y-3">
        <div>
          <label className="text-sm font-semibold text-[#5a4a3a] block mb-1">Category *</label>
          <select value={form.category} onChange={e => setForm({ ...form, category: e.target.value })} className="input-field">
            {EXPENSE_CATEGORIES.map(c => <option key={c} value={c}>{capitalize(c)}</option>)}
          </select>
        </div>
        <div>
          <label className="text-sm font-semibold text-[#5a4a3a] block mb-1">Amount (ZMW) *</label>
          <input type="number" step="0.01" min="0" value={form.amount} onChange={e => setForm({ ...form, amount: e.target.value })} className="input-field" placeholder="0.00" />
        </div>
        <div>
          <label className="text-sm font-semibold text-[#5a4a3a] block mb-1">Date *</label>
          <input type="date" value={form.expense_date} onChange={e => setForm({ ...form, expense_date: e.target.value })} className="input-field" />
        </div>
        <div>
          <label className="text-sm font-semibold text-[#5a4a3a] block mb-1">Payment Method</label>
          <select value={form.payment_method} onChange={e => setForm({ ...form, payment_method: e.target.value })} className="input-field">
            {PAYMENT_METHODS.map(m => <option key={m} value={m}>{capitalize(m)}</option>)}
          </select>
        </div>
        <div>
          <label className="text-sm font-semibold text-[#5a4a3a] block mb-1">Description</label>
          <textarea value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} className="input-field" rows={2} />
        </div>
        <div>
          <label className="text-sm font-semibold text-[#5a4a3a] block mb-1">Receipt Reference</label>
          <input type="text" value={form.receipt_reference} onChange={e => setForm({ ...form, receipt_reference: e.target.value })} className="input-field" />
        </div>
      </div>
    )

    if (tab === "budgets") return (
      <div className="space-y-3">
        <div>
          <label className="text-sm font-semibold text-[#5a4a3a] block mb-1">Category *</label>
          <select value={form.category} onChange={e => setForm({ ...form, category: e.target.value })} className="input-field">
            {EXPENSE_CATEGORIES.map(c => <option key={c} value={c}>{capitalize(c)}</option>)}
          </select>
        </div>
        <div>
          <label className="text-sm font-semibold text-[#5a4a3a] block mb-1">Planned Amount (ZMW) *</label>
          <input type="number" step="0.01" min="0" value={form.amount_planned} onChange={e => setForm({ ...form, amount_planned: e.target.value })} className="input-field" placeholder="0.00" />
        </div>
        <div>
          <label className="text-sm font-semibold text-[#5a4a3a] block mb-1">Period *</label>
          <input type="month" value={form.period} onChange={e => setForm({ ...form, period: e.target.value })} className="input-field" />
        </div>
        <div>
          <label className="text-sm font-semibold text-[#5a4a3a] block mb-1">Notes</label>
          <textarea value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} className="input-field" rows={2} />
        </div>
      </div>
    )

    if (tab === "forecasts") return (
      <div className="space-y-3">
        <div>
          <label className="text-sm font-semibold text-[#5a4a3a] block mb-1">Type *</label>
          <select value={form.type} onChange={e => setForm({ ...form, type: e.target.value })} className="input-field">
            {FORECAST_TYPES.map(t => <option key={t} value={t}>{capitalize(t)}</option>)}
          </select>
        </div>
        <div>
          <label className="text-sm font-semibold text-[#5a4a3a] block mb-1">Projected Amount (ZMW) *</label>
          <input type="number" step="0.01" value={form.amount_projected} onChange={e => setForm({ ...form, amount_projected: e.target.value })} className="input-field" placeholder="0.00" />
        </div>
        <div>
          <label className="text-sm font-semibold text-[#5a4a3a] block mb-1">Period *</label>
          <input type="month" value={form.period} onChange={e => setForm({ ...form, period: e.target.value })} className="input-field" />
        </div>
        <div>
          <label className="text-sm font-semibold text-[#5a4a3a] block mb-1">Assumptions</label>
          <textarea value={form.assumptions} onChange={e => setForm({ ...form, assumptions: e.target.value })} className="input-field" rows={3} />
        </div>
      </div>
    )

    if (tab === "acquisitions") return (
      <div className="space-y-3">
        <div>
          <label className="text-sm font-semibold text-[#5a4a3a] block mb-1">Item Name *</label>
          <input type="text" value={form.item_name} onChange={e => setForm({ ...form, item_name: e.target.value })} className="input-field" placeholder="e.g. Heat Press Machine" />
        </div>
        <div>
          <label className="text-sm font-semibold text-[#5a4a3a] block mb-1">Amount (ZMW) *</label>
          <input type="number" step="0.01" min="0" value={form.amount} onChange={e => setForm({ ...form, amount: e.target.value })} className="input-field" placeholder="0.00" />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-sm font-semibold text-[#5a4a3a] block mb-1">Category</label>
            <select value={form.category} onChange={e => setForm({ ...form, category: e.target.value })} className="input-field">
              {ACQUISITION_CATEGORIES.map(c => <option key={c} value={c}>{capitalize(c)}</option>)}
            </select>
          </div>
          <div>
            <label className="text-sm font-semibold text-[#5a4a3a] block mb-1">Status</label>
            <select value={form.status} onChange={e => setForm({ ...form, status: e.target.value })} className="input-field">
              {ACQUISITION_STATUSES.map(s => <option key={s} value={s}>{capitalize(s)}</option>)}
            </select>
          </div>
        </div>
        <div>
          <label className="text-sm font-semibold text-[#5a4a3a] block mb-1">Vendor</label>
          <input type="text" value={form.vendor} onChange={e => setForm({ ...form, vendor: e.target.value })} className="input-field" />
        </div>
        <div>
          <label className="text-sm font-semibold text-[#5a4a3a] block mb-1">Date Acquired</label>
          <input type="date" value={form.date_acquired} onChange={e => setForm({ ...form, date_acquired: e.target.value })} className="input-field" />
        </div>
        <div>
          <label className="text-sm font-semibold text-[#5a4a3a] block mb-1">Description</label>
          <textarea value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} className="input-field" rows={2} />
        </div>
        <div>
          <label className="text-sm font-semibold text-[#5a4a3a] block mb-1">Notes</label>
          <textarea value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} className="input-field" rows={2} />
        </div>
      </div>
    )
  }

  return (
    <>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-3xl font-serif font-light text-[#2c2c2c] tracking-wide">Finance</h1>
          <p className="text-[#8b8178] text-sm mt-1">Manage expenses, budgets, forecasts &amp; acquisitions</p>
        </div>
        <div className="flex items-center gap-3">
          <input
            type="month"
            value={filterPeriod}
            onChange={e => setFilterPeriod(e.target.value)}
            className="px-3 py-2 border border-[#e8e2da] rounded-xl text-sm bg-white focus:ring-2 focus:ring-[#8b6f47] outline-none"
          />
          <button onClick={openCreate} className="btn-primary flex items-center gap-2">
            <Plus size={18} /> Add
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

      {/* Summary */}
      <div className="card-stat mb-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-[#8b8178]">Total {capitalize(tab)} ({filterPeriod})</p>
            <p className="text-2xl font-black text-[#2c2c2c]">{formatPrice(totalAmount)}</p>
          </div>
          <div className="text-sm text-[#8b8178]">{data.length} records</div>
        </div>
      </div>

      {/* Data Table */}
      <div className="card">
        {loading ? (
          <div className="flex justify-center py-12"><Loader2 className="animate-spin text-[#8b6f47]" size={32} /></div>
        ) : data.length === 0 ? (
          <p className="text-center text-gray-400 py-12">No {tab} records for {filterPeriod}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[#e8e2da]">
                  {tab === "expenses" && (
                    <>
                      <th className="text-left py-3 px-4 text-[#8b8178] font-medium">Category</th>
                      <th className="text-left py-3 px-4 text-[#8b8178] font-medium">Description</th>
                      <th className="text-right py-3 px-4 text-[#8b8178] font-medium">Amount</th>
                      <th className="text-left py-3 px-4 text-[#8b8178] font-medium">Date</th>
                      <th className="text-left py-3 px-4 text-[#8b8178] font-medium">Method</th>
                    </>
                  )}
                  {tab === "budgets" && (
                    <>
                      <th className="text-left py-3 px-4 text-[#8b8178] font-medium">Category</th>
                      <th className="text-right py-3 px-4 text-[#8b8178] font-medium">Planned</th>
                      <th className="text-left py-3 px-4 text-[#8b8178] font-medium">Period</th>
                      <th className="text-left py-3 px-4 text-[#8b8178] font-medium">Notes</th>
                    </>
                  )}
                  {tab === "forecasts" && (
                    <>
                      <th className="text-left py-3 px-4 text-[#8b8178] font-medium">Type</th>
                      <th className="text-right py-3 px-4 text-[#8b8178] font-medium">Projected</th>
                      <th className="text-left py-3 px-4 text-[#8b8178] font-medium">Period</th>
                      <th className="text-left py-3 px-4 text-[#8b8178] font-medium">Assumptions</th>
                    </>
                  )}
                  {tab === "acquisitions" && (
                    <>
                      <th className="text-left py-3 px-4 text-[#8b8178] font-medium">Item</th>
                      <th className="text-right py-3 px-4 text-[#8b8178] font-medium">Amount</th>
                      <th className="text-left py-3 px-4 text-[#8b8178] font-medium">Status</th>
                      <th className="text-left py-3 px-4 text-[#8b8178] font-medium">Vendor</th>
                    </>
                  )}
                  <th className="text-right py-3 px-4 text-[#8b8178] font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {data.map((item: any) => (
                  <tr key={item.id} className="border-b border-[#f0ebe3] hover:bg-[#faf8f5] transition-colors">
                    {tab === "expenses" && (
                      <>
                        <td className="py-3 px-4"><span className="px-2.5 py-1 rounded-full text-xs font-bold bg-red-50 text-red-700">{capitalize(item.category)}</span></td>
                        <td className="py-3 px-4 text-[#5a4a3a] max-w-[200px] truncate">{item.description || "-"}</td>
                        <td className="py-3 px-4 text-right font-bold text-[#2c2c2c]">{formatPrice(Number(item.amount))}</td>
                        <td className="py-3 px-4 text-[#8b8178]">{item.expense_date}</td>
                        <td className="py-3 px-4 text-[#8b8178]">{capitalize(item.payment_method || "cash")}</td>
                      </>
                    )}
                    {tab === "budgets" && (
                      <>
                        <td className="py-3 px-4"><span className="px-2.5 py-1 rounded-full text-xs font-bold bg-blue-50 text-blue-700">{capitalize(item.category)}</span></td>
                        <td className="py-3 px-4 text-right font-bold text-[#2c2c2c]">{formatPrice(Number(item.amount_planned))}</td>
                        <td className="py-3 px-4 text-[#8b8178]">{item.period}</td>
                        <td className="py-3 px-4 text-[#5a4a3a] max-w-[200px] truncate">{item.notes || "-"}</td>
                      </>
                    )}
                    {tab === "forecasts" && (
                      <>
                        <td className="py-3 px-4"><span className="px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700">{capitalize(item.type)}</span></td>
                        <td className="py-3 px-4 text-right font-bold text-[#2c2c2c]">{formatPrice(Number(item.amount_projected))}</td>
                        <td className="py-3 px-4 text-[#8b8178]">{item.period}</td>
                        <td className="py-3 px-4 text-[#5a4a3a] max-w-[200px] truncate">{item.assumptions || "-"}</td>
                      </>
                    )}
                    {tab === "acquisitions" && (
                      <>
                        <td className="py-3 px-4 font-semibold text-[#2c2c2c]">{item.item_name}</td>
                        <td className="py-3 px-4 text-right font-bold text-[#2c2c2c]">{formatPrice(Number(item.amount))}</td>
                        <td className="py-3 px-4"><span className={`px-2.5 py-1 rounded-full text-xs font-bold ${getStatusBadge(item.status)}`}>{capitalize(item.status)}</span></td>
                        <td className="py-3 px-4 text-[#5a4a3a]">{item.vendor || "-"}</td>
                      </>
                    )}
                    <td className="py-3 px-4 text-right">
                      <button onClick={() => openEdit(item)} className="p-2 hover:bg-[#f0ebe3] rounded-lg transition-colors mr-1"><Edit2 size={16} className="text-[#8b6f47]" /></button>
                      <button onClick={() => handleDelete(item.id)} className="p-2 hover:bg-red-50 rounded-lg transition-colors"><Trash2 size={16} className="text-red-400" /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setShowModal(false)}>
          <div className="bg-white rounded-2xl p-6 w-full max-w-md max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
            <h2 className="text-xl font-serif font-bold text-[#2c2c2c] mb-4">
              {editingItem ? `Edit ${capitalize(tab).slice(0, -1)}` : `Add ${capitalize(tab).slice(0, -1)}`}
            </h2>

            {error && <div className="mb-4 p-3 bg-red-50 text-red-700 text-sm rounded-xl">{error}</div>}

            {renderFormFields()}

            <div className="flex gap-3 mt-6">
              <button onClick={() => setShowModal(false)} className="flex-1 px-4 py-2.5 border border-[#e8e2da] rounded-xl text-sm font-semibold text-[#5a4a3a] hover:bg-[#f0ebe3] transition-colors">
                Cancel
              </button>
              <button onClick={handleSave} disabled={saving} className="flex-1 btn-primary flex items-center justify-center gap-2 disabled:opacity-50">
                {saving && <Loader2 size={16} className="animate-spin" />}
                {editingItem ? "Update" : "Create"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
