// User & Authentication
export interface User {
  id: string
  phone_number: string
  role: "admin" | "cashier" | "customer"
  outlet_id?: string
  first_name: string
  last_name: string
  email?: string
  created_at: string
}

// Products
export interface Product {
  id: string
  type: "round_neck" | "golf" | "kids" | "cap"
  color: string
  size: string
  retail_price: number
  wholesale_price: number
  created_at: string
}

// Inventory
export interface InventoryBatch {
  id: string
  batch_code: string // e.g., "2026-04-12-001"
  product_id: string
  outlet_id: string
  quantity: number
  unit_cost: number
  received_date: string
  created_at: string
}

export interface InventoryMovement {
  id: string
  batch_id: string
  type: "in" | "out" | "adjustment"
  quantity: number
  reference: string // order_id or reason
  created_at: string
}

// Orders
export interface Order {
  id: string
  order_number: string
  customer_id?: string
  outlet_id: string
  created_by_id: string
  status: "draft" | "pending" | "confirmed" | "packed" | "shipped" | "delivered" | "cancelled"
  order_type: "retail" | "wholesale" | "pos"
  total_amount: number
  tax_amount: number
  payment_status: "pending" | "partial" | "paid"
  payment_method?: "mobile_money" | "cash" | "card"
  delivery_type: "pickup" | "delivery"
  delivery_address?: string
  notes?: string
  created_at: string
  updated_at: string
}

export interface OrderItem {
  id: string
  order_id: string
  product_id: string
  quantity: number
  unit_price: number
  subtotal: number
  created_at: string
}

// Payments
export interface Payment {
  id: string
  order_id: string
  amount: number
  currency: string
  payment_method: "mobile_money" | "cash" | "card"
  status: "pending" | "completed" | "failed"
  reference: string
  phone_number?: string
  created_at: string
  updated_at: string
}

// Customer
export interface Customer {
  id: string
  phone_number: string
  email?: string
  first_name: string
  last_name: string
  customer_type: "retail" | "wholesale"
  wholesale_tier?: 1 | 2 | 3
  default_outlet_id?: string
  total_spent: number
  created_at: string
}

// Outlets
export interface Outlet {
  id: string
  name: string
  location: string
  phone: string
  latitude?: number
  longitude?: number
  created_at: string
}

// Reports
export interface DailySalesReport {
  date: string
  total_sales: number
  total_items_sold: number
  payment_breakdown: {
    cash: number
    mobile_money: number
    card: number
  }
  top_products: Array<{ product_id: string; quantity: number }>
}

export interface InventoryReport {
  date: string
  outlet_id: string
  products: Array<{
    product_id: string
    current_stock: number
    low_stock_threshold: number
    is_low: boolean
  }>
}
