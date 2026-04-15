"use client"

import { useState, useEffect } from "react"
import { Plus, Edit2, Trash2, Users, Phone, Shield, Eye, EyeOff, Loader2 } from "lucide-react"

interface StaffUser {
  id: string
  phone_number: string
  first_name: string
  last_name: string | null
  role: string
  outlet_id: string | null
  created_at: string
}

export default function StaffPage() {
  const [users, setUsers] = useState<StaffUser[]>([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [editingUser, setEditingUser] = useState<StaffUser | null>(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState("")

  const [form, setForm] = useState({
    phone_number: "",
    first_name: "",
    last_name: "",
    role: "cashier",
    pin: "",
  })
  const [showPin, setShowPin] = useState(false)

  useEffect(() => {
    fetchUsers()
  }, [])

  const fetchUsers = async () => {
    try {
      setLoading(true)
      const res = await fetch("/api/admin/users")
      const data = await res.json()
      if (data.users) setUsers(data.users)
    } catch {
      console.error("Failed to fetch staff")
    } finally {
      setLoading(false)
    }
  }

  const openCreate = () => {
    setEditingUser(null)
    setForm({ phone_number: "", first_name: "", last_name: "", role: "cashier", pin: "" })
    setError("")
    setShowPin(false)
    setShowModal(true)
  }

  const openEdit = (user: StaffUser) => {
    setEditingUser(user)
    setForm({
      phone_number: user.phone_number,
      first_name: user.first_name,
      last_name: user.last_name || "",
      role: user.role,
      pin: "",
    })
    setError("")
    setShowPin(false)
    setShowModal(true)
  }

  const handleSave = async () => {
    setError("")
    setSaving(true)
    try {
      if (editingUser) {
        const body: Record<string, string> = {
          id: editingUser.id,
          first_name: form.first_name,
          last_name: form.last_name,
          role: form.role,
        }
        if (form.pin) body.pin = form.pin
        const res = await fetch("/api/admin/users", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        })
        const data = await res.json()
        if (!res.ok) throw new Error(data.error || "Update failed")
      } else {
        if (!form.pin) { setError("PIN is required for new staff"); setSaving(false); return }
        const res = await fetch("/api/admin/users", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(form),
        })
        const data = await res.json()
        if (!res.ok) throw new Error(data.error || "Create failed")
      }
      setShowModal(false)
      fetchUsers()
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "An error occurred")
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (user: StaffUser) => {
    if (!confirm(`Remove ${user.first_name} ${user.last_name || ""}? This action cannot be undone.`)) return
    try {
      const res = await fetch("/api/admin/users", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: user.id }),
      })
      if (!res.ok) {
        const data = await res.json()
        alert(data.error || "Delete failed")
        return
      }
      fetchUsers()
    } catch {
      alert("Failed to delete user")
    }
  }

  if (loading) {
    return <div className="flex items-center justify-center py-32"><div className="animate-spin w-10 h-10 border-4 border-[#8b6f47] border-t-transparent rounded-full" /></div>
  }

  return (
    <>
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-3xl font-serif font-light text-[#2c2c2c] tracking-wide">Staff Management</h1>
          <p className="text-[#8b8178] text-sm mt-1">{users.length} staff members</p>
        </div>
        <button onClick={openCreate} className="btn-primary flex items-center gap-2">
          <Plus size={18} /> Add Staff
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="card-stat">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-blue-100 rounded-xl flex items-center justify-center"><Users size={20} className="text-blue-600" /></div>
            <div>
              <p className="text-2xl font-black">{users.length}</p>
              <p className="text-xs text-gray-500">Total Staff</p>
            </div>
          </div>
        </div>
        <div className="card-stat">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-amber-100 rounded-xl flex items-center justify-center"><Shield size={20} className="text-amber-600" /></div>
            <div>
              <p className="text-2xl font-black">{users.filter(u => u.role === "admin").length}</p>
              <p className="text-xs text-gray-500">Admins</p>
            </div>
          </div>
        </div>
        <div className="card-stat">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-emerald-100 rounded-xl flex items-center justify-center"><Phone size={20} className="text-emerald-600" /></div>
            <div>
              <p className="text-2xl font-black">{users.filter(u => u.role === "cashier").length}</p>
              <p className="text-xs text-gray-500">Cashiers</p>
            </div>
          </div>
        </div>
      </div>

      {/* Staff Table */}
      <div className="card">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[#e8e2da]">
                <th className="text-left py-3 px-4 text-[#8b8178] font-medium">Name</th>
                <th className="text-left py-3 px-4 text-[#8b8178] font-medium">Phone</th>
                <th className="text-left py-3 px-4 text-[#8b8178] font-medium">Role</th>
                <th className="text-left py-3 px-4 text-[#8b8178] font-medium">Added</th>
                <th className="text-right py-3 px-4 text-[#8b8178] font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr key={user.id} className="border-b border-[#f0ebe3] hover:bg-[#faf8f5] transition-colors">
                  <td className="py-3 px-4 font-semibold text-[#2c2c2c]">{user.first_name} {user.last_name || ""}</td>
                  <td className="py-3 px-4 text-[#5a4a3a]">{user.phone_number}</td>
                  <td className="py-3 px-4">
                    <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${user.role === "admin" ? "bg-amber-100 text-amber-700" : "bg-blue-100 text-blue-700"}`}>
                      {user.role}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-[#8b8178]">{new Date(user.created_at).toLocaleDateString()}</td>
                  <td className="py-3 px-4 text-right">
                    <button onClick={() => openEdit(user)} className="p-2 hover:bg-[#f0ebe3] rounded-lg transition-colors mr-1">
                      <Edit2 size={16} className="text-[#8b6f47]" />
                    </button>
                    <button onClick={() => handleDelete(user)} className="p-2 hover:bg-red-50 rounded-lg transition-colors">
                      <Trash2 size={16} className="text-red-400" />
                    </button>
                  </td>
                </tr>
              ))}
              {users.length === 0 && (
                <tr><td colSpan={5} className="py-8 text-center text-gray-400">No staff members found</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setShowModal(false)}>
          <div className="bg-white rounded-2xl p-6 w-full max-w-md" onClick={(e) => e.stopPropagation()}>
            <h2 className="text-xl font-serif font-bold text-[#2c2c2c] mb-4">
              {editingUser ? "Edit Staff Member" : "Add New Staff"}
            </h2>

            {error && <div className="mb-4 p-3 bg-red-50 text-red-700 text-sm rounded-xl">{error}</div>}

            <div className="space-y-4">
              <div>
                <label className="text-sm font-semibold text-[#5a4a3a] block mb-1">First Name *</label>
                <input
                  type="text"
                  value={form.first_name}
                  onChange={(e) => setForm({ ...form, first_name: e.target.value })}
                  className="w-full px-4 py-2.5 border border-[#e8e2da] rounded-xl text-sm focus:ring-2 focus:ring-[#8b6f47] focus:border-transparent outline-none"
                  placeholder="John"
                />
              </div>
              <div>
                <label className="text-sm font-semibold text-[#5a4a3a] block mb-1">Last Name</label>
                <input
                  type="text"
                  value={form.last_name}
                  onChange={(e) => setForm({ ...form, last_name: e.target.value })}
                  className="w-full px-4 py-2.5 border border-[#e8e2da] rounded-xl text-sm focus:ring-2 focus:ring-[#8b6f47] focus:border-transparent outline-none"
                  placeholder="Doe"
                />
              </div>
              <div>
                <label className="text-sm font-semibold text-[#5a4a3a] block mb-1">Phone Number *</label>
                <input
                  type="tel"
                  value={form.phone_number}
                  onChange={(e) => setForm({ ...form, phone_number: e.target.value })}
                  disabled={!!editingUser}
                  className="w-full px-4 py-2.5 border border-[#e8e2da] rounded-xl text-sm focus:ring-2 focus:ring-[#8b6f47] focus:border-transparent outline-none disabled:opacity-50"
                  placeholder="+260977000001"
                />
              </div>
              <div>
                <label className="text-sm font-semibold text-[#5a4a3a] block mb-1">Role *</label>
                <select
                  value={form.role}
                  onChange={(e) => setForm({ ...form, role: e.target.value })}
                  className="w-full px-4 py-2.5 border border-[#e8e2da] rounded-xl text-sm focus:ring-2 focus:ring-[#8b6f47] focus:border-transparent outline-none bg-white"
                >
                  <option value="cashier">Cashier</option>
                  <option value="admin">Admin</option>
                </select>
              </div>
              <div>
                <label className="text-sm font-semibold text-[#5a4a3a] block mb-1">
                  PIN {editingUser ? "(leave blank to keep current)" : "*"}
                </label>
                <div className="relative">
                  <input
                    type={showPin ? "text" : "password"}
                    value={form.pin}
                    onChange={(e) => setForm({ ...form, pin: e.target.value.replace(/\D/g, "").slice(0, 6) })}
                    className="w-full px-4 py-2.5 border border-[#e8e2da] rounded-xl text-sm focus:ring-2 focus:ring-[#8b6f47] focus:border-transparent outline-none pr-10"
                    placeholder="4-6 digit PIN"
                    inputMode="numeric"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPin(!showPin)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                  >
                    {showPin ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <button onClick={() => setShowModal(false)} className="flex-1 px-4 py-2.5 border border-[#e8e2da] rounded-xl text-sm font-semibold text-[#5a4a3a] hover:bg-[#f0ebe3] transition-colors">
                Cancel
              </button>
              <button
                onClick={handleSave}
                disabled={saving || !form.first_name || (!editingUser && !form.pin)}
                className="flex-1 btn-primary flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {saving && <Loader2 size={16} className="animate-spin" />}
                {editingUser ? "Update" : "Create"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
