"use client"

import { useState, useEffect } from "react"
import { Plus, Edit2, Trash2, AlertTriangle, Package, Search } from "lucide-react"
import { supabase } from "@/lib/supabase"

export default function InventoryPage() {
  const [inventory, setInventory] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState("")

  useEffect(() => {
    fetchInventory()
  }, [])

  const fetchInventory = async () => {
    try {
      setLoading(true)
      const { data, error } = await supabase
        .from('inventory_batches')
        .select('*, products(*)')
        .order('received_date', { ascending: false })

      if (error) throw error

      const getProductImage = (type: string, color: string): string => {
        const c = (color || '').toLowerCase().replace(/\s+/g, '_')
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

      if (data && data.length > 0) {
        setInventory(data.map((b: any) => ({
          id: b.id,
          name: b.products?.name || 'Unknown',
          image: getProductImage(b.products?.type || '', b.products?.color || ''),
          size: b.products?.size || '-',
          stock: b.quantity,
          minStock: 20,
          lastRestocked: new Date(b.received_date).toISOString().split('T')[0],
          batch: b.batch_code,
        })))
      } else {
        setInventory([])
      }
    } catch (error) {
      console.error("Failed to load inventory", error)
    } finally {
      setLoading(false)
    }
  }

  const isLowStock = (stock: number, minStock: number) => stock <= minStock
  const getLowStockItems = () => inventory.filter((item) => isLowStock(item.stock, item.minStock))
  const totalStock = inventory.reduce((sum, item) => sum + item.stock, 0)
  const filteredInventory = inventory.filter((item) => item.name.toLowerCase().includes(search.toLowerCase()))

  if (loading) {
    return <div className="flex items-center justify-center py-32"><div className="animate-spin w-10 h-10 border-4 border-[#8b6f47] border-t-transparent rounded-full" /></div>
  }

  return (
    <>
          <div className="flex justify-between items-center mb-6">
            <div>
              <h1 className="text-3xl font-serif font-light text-[#2c2c2c] tracking-wide">Inventory</h1>
              <p className="text-[#8b8178] text-sm mt-1">{totalStock} total items across {inventory.length} products</p>
            </div>
            <button className="btn-primary flex items-center gap-2">
              <Plus size={18} />
              Add Stock
            </button>
          </div>

          {/* Stats Row */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
            <div className="card-stat">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-blue-100 rounded-xl flex items-center justify-center">
                  <Package size={20} className="text-blue-600" />
                </div>
                <div>
                  <p className="text-2xl font-black text-gray-900">{totalStock}</p>
                  <p className="text-xs text-gray-500">Total Items</p>
                </div>
              </div>
            </div>
            <div className="card-stat">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-amber-100 rounded-xl flex items-center justify-center">
                  <AlertTriangle size={20} className="text-amber-600" />
                </div>
                <div>
                  <p className="text-2xl font-black text-amber-600">{getLowStockItems().length}</p>
                  <p className="text-xs text-gray-500">Low Stock</p>
                </div>
              </div>
            </div>
            <div className="card-stat">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-red-100 rounded-xl flex items-center justify-center">
                  <span className="text-red-600 font-bold text-sm">0</span>
                </div>
                <div>
                  <p className="text-2xl font-black text-red-600">0</p>
                  <p className="text-xs text-gray-500">Out of Stock</p>
                </div>
              </div>
            </div>
            <div className="card-stat">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-emerald-100 rounded-xl flex items-center justify-center">
                  <span className="text-emerald-600 font-bold text-sm">{inventory.length}</span>
                </div>
                <div>
                  <p className="text-2xl font-black text-emerald-600">{inventory.length}</p>
                  <p className="text-xs text-gray-500">Product Types</p>
                </div>
              </div>
            </div>
          </div>

          {/* Low Stock Alert */}
          {getLowStockItems().length > 0 && (
            <div className="bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200 rounded-2xl p-4 mb-6 flex items-center gap-4">
              <div className="w-10 h-10 bg-amber-500 rounded-xl flex items-center justify-center flex-shrink-0">
                <AlertTriangle size={20} className="text-white" />
              </div>
              <div>
                <h3 className="font-bold text-amber-800">Low Stock Alert</h3>
                <p className="text-sm text-amber-700">{getLowStockItems().length} item(s) are below minimum stock level</p>
              </div>
            </div>
          )}

          {/* Search Bar */}
          <div className="relative mb-4">
            <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Search products..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-11 pr-4 py-3 bg-white border border-[#e8e2da] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#8b6f47] focus:border-transparent"
            />
          </div>

          {/* Inventory Table */}
          <div className="card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-100">
                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Product</th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Batch</th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Size</th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Stock</th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Status</th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Restocked</th>
                    <th className="px-6 py-4 text-center text-xs font-semibold text-gray-500 uppercase tracking-wider">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {filteredInventory.map((item) => (
                    <tr key={item.id} className="hover:bg-gray-50/50 transition-colors">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 bg-[#f0ebe3] rounded-lg flex items-center justify-center overflow-hidden p-1 flex-shrink-0">
                            <img src={item.image} alt={item.name} className="w-full h-full object-contain" />
                          </div>
                          <span className="font-semibold text-gray-900">{item.name}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-xs font-mono text-gray-500">{item.batch}</td>
                      <td className="px-6 py-4 text-gray-600">{item.size}</td>
                      <td className="px-6 py-4">
                        <span className="font-bold text-gray-900">{item.stock}</span>
                        <span className="text-xs text-gray-400 ml-1">/ min {item.minStock}</span>
                      </td>
                      <td className="px-6 py-4">
                        {isLowStock(item.stock, item.minStock) ? (
                          <span className="badge-danger">Low Stock</span>
                        ) : (
                          <span className="badge-success">In Stock</span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-500">{item.lastRestocked}</td>
                      <td className="px-6 py-4">
                        <div className="flex justify-center gap-2">
                          <button className="w-8 h-8 bg-blue-50 rounded-lg flex items-center justify-center text-blue-600 hover:bg-blue-100 transition-colors" title="Edit">
                            <Edit2 size={14} />
                          </button>
                          <button className="w-8 h-8 bg-red-50 rounded-lg flex items-center justify-center text-red-600 hover:bg-red-100 transition-colors" title="Delete">
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
    </>
  )
}
