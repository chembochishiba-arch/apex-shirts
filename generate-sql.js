const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const dailySales = JSON.parse(fs.readFileSync(path.join(__dirname, 'parsed-sales-final.json')));

function uuid() { return crypto.randomUUID(); }

// Cairo Road outlet ID (from schema)
const OUTLET_ID = '11111111-1111-1111-1111-111111111111';
const ADMIN_ID = '22222222-2222-2222-2222-222222222222';
const CUSTOMER_ID = '33333333-3333-3333-3333-333333333333';

// Product name -> product UUIDs (deterministic from schema)
const productMap = {
  'Round Neck': { retail: null, wholesale: null },
  'Round Neck Promo': { retail: null, wholesale: null },
  'Round Neck 180G': { retail: null },
  'Round Neck 160G': { retail: null },
  'Golf': { retail: null, wholesale: null },
  'Golf Promo': { retail: null },
  'Cap': { retail: null },
  'Kids': { retail: null },
};

// We'll use deterministic UUIDs based on product name + order type
function productUUID(name, orderType) {
  const hash = crypto.createHash('md5').update(`${name}-${orderType}`).digest('hex');
  return `${hash.slice(0,8)}-${hash.slice(8,12)}-4${hash.slice(13,16)}-a${hash.slice(17,20)}-${hash.slice(20,32)}`;
}

// Build product lookup
const products = [];
const productLookup = {};
const productDefs = [
  { name: 'Round Neck - White', base: 'Round Neck', sizes: ['S','M','L','XL','XXL'], retailPrice: 75, wholesalePrice: 70 },
  { name: 'Round Neck - Black', base: 'Round Neck', sizes: ['S','M','L','XL','XXL'], retailPrice: 75, wholesalePrice: 70 },
  { name: 'Round Neck - Red', base: 'Round Neck', sizes: ['S','M','L','XL','XXL'], retailPrice: 75, wholesalePrice: 70 },
  { name: 'Round Neck - Beige', base: 'Round Neck', sizes: ['S','M','L','XL','XXL'], retailPrice: 75, wholesalePrice: 70 },
  { name: 'Round Neck Promo', base: 'Round Neck Promo', sizes: ['S','M','L','XL'], retailPrice: 68, wholesalePrice: 65 },
  { name: 'Round Neck 180G', base: 'Round Neck 180G', sizes: ['M','L','XL'], retailPrice: 65 },
  { name: 'Round Neck 160G', base: 'Round Neck 160G', sizes: ['M','L','XL'], retailPrice: 55 },
  { name: 'Golf - White', base: 'Golf', sizes: ['S','M','L','XL','XXL'], retailPrice: 150, wholesalePrice: 145 },
  { name: 'Golf - Black', base: 'Golf', sizes: ['S','M','L','XL','XXL'], retailPrice: 150, wholesalePrice: 145 },
  { name: 'Golf Promo', base: 'Golf Promo', sizes: ['M','L','XL'], retailPrice: 130 },
  { name: 'Cap - White', base: 'Cap', sizes: ['One Size'], retailPrice: 30 },
  { name: "Kids' Round Neck", base: 'Kids', sizes: ['2-3Y','4-5Y','6-7Y','8-9Y','10-11Y'], retailPrice: 65 },
];

// For each sale, we need to pick a product. Use round-robin within the base category.
const productsByBase = {};
for (const pd of productDefs) {
  const id = productUUID(pd.name, 'main');
  products.push({ id, name: pd.name, base: pd.base, retailPrice: pd.retailPrice, wholesalePrice: pd.wholesalePrice });
  if (!productsByBase[pd.base]) productsByBase[pd.base] = [];
  productsByBase[pd.base].push(id);
}

// Generate SQL
const sqlParts = [];

// Part 0: Cleanup + expenses table + products
let part0 = `-- CORRECTED HISTORICAL DATA - Part 0: Setup
-- Run this FIRST - it cleans existing data and recreates products

-- Delete existing historical data
DELETE FROM payments;
DELETE FROM order_items;
DELETE FROM orders;
DELETE FROM inventory_movements;
DELETE FROM inventory_batches;
DELETE FROM audit_logs;

-- Create daily_expenses table if not exists
CREATE TABLE IF NOT EXISTS daily_expenses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  outlet_id UUID REFERENCES outlets(id),
  expense_date DATE NOT NULL,
  category VARCHAR(100) NOT NULL,
  amount DECIMAL(10, 2) NOT NULL,
  notes TEXT,
  created_by_id UUID REFERENCES users(id),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Delete existing expenses if any
DELETE FROM daily_expenses;

-- Delete existing products and re-insert
DELETE FROM products;

-- Insert products
`;

for (const p of products) {
  const imgUrl = p.base === 'Round Neck' ? (p.name.includes('Black') ? '/images/products/icon-round-neck-black.png' :
    p.name.includes('Red') ? '/images/products/icon-round-neck-red.png' :
    p.name.includes('Beige') ? '/images/products/icon-round-neck-beige.png' : '/images/products/icon-round-neck.png') :
    p.base === 'Golf' ? (p.name.includes('Black') ? '/images/products/icon-golf-black.svg' : '/images/products/icon-golf.svg') :
    p.base === 'Golf Promo' ? '/images/products/icon-golf.svg' :
    p.base === 'Cap' ? '/images/products/icon-cap.svg' :
    p.base === 'Kids' ? '/images/products/icon-round-neck.png' :
    p.base.includes('Promo') ? '/images/products/icon-round-neck.png' :
    p.base.includes('180G') || p.base.includes('160G') ? '/images/products/icon-round-neck.png' :
    '/images/products/icon-round-neck.png';

  const category = p.base.includes('Golf') ? 'golf_shirt' :
    p.base === 'Cap' ? 'cap' :
    p.base === 'Kids' ? 'kids' : 'round_neck';

  part0 += `INSERT INTO products (id, name, category, retail_price, wholesale_price, image_url, is_active)
VALUES ('${p.id}', '${p.name.replace(/'/g, "''")}', '${category}', ${p.retailPrice}, ${p.wholesalePrice || p.retailPrice}, '${imgUrl}', true);\n`;
}

// Seed inventory batches (1000 units each at Cairo Road)
part0 += `\n-- Seed inventory (1000 units each)\n`;
for (const p of products) {
  const batchId = uuid();
  part0 += `INSERT INTO inventory_batches (id, product_id, outlet_id, quantity_received, quantity_remaining, cost_per_unit, received_at)
VALUES ('${batchId}', '${p.id}', '${OUTLET_ID}', 1000, 1000, ${Math.round(p.retailPrice * 0.4)}, '2024-12-01');\n`;
}

sqlParts.push(part0);

// Generate orders, order_items, payments
let orderCount = 0;
const orderSQL = [];

// Round-robin index per product base
const rrIndex = {};

dailySales.forEach((day, dayIdx) => {
  // Group sales by hour to create distinct orders
  // Each unique (date, orderType) combination = 1 order
  const orderGroups = {};
  day.sales.forEach(s => {
    const key = s.orderType;
    if (!orderGroups[key]) orderGroups[key] = [];
    orderGroups[key].push(s);
  });

  Object.entries(orderGroups).forEach(([orderType, sales]) => {
    orderCount++;
    const orderId = uuid();
    const paymentId = uuid();
    const totalAmount = sales.reduce((sum, s) => sum + s.amount, 0);
    const totalItems = sales.reduce((sum, s) => sum + s.qty, 0);

    // Random hour between 8-17
    const hour = 8 + (orderCount % 10);
    const minute = (orderCount * 7) % 60;
    const orderDate = `${day.date}T${String(hour).padStart(2,'0')}:${String(minute).padStart(2,'0')}:00+02:00`;

    let orderSQL_str = `INSERT INTO orders (id, outlet_id, customer_id, created_by_id, order_type, status, total_amount, created_at)
VALUES ('${orderId}', '${OUTLET_ID}', '${CUSTOMER_ID}', '${ADMIN_ID}', '${orderType}', 'completed', ${totalAmount}, '${orderDate}');\n`;

    // Order items
    sales.forEach(s => {
      const itemId = uuid();
      const baseProducts = productsByBase[s.product];
      if (!baseProducts || baseProducts.length === 0) return;
      if (!rrIndex[s.product]) rrIndex[s.product] = 0;
      const productId = baseProducts[rrIndex[s.product] % baseProducts.length];
      rrIndex[s.product]++;

      orderSQL_str += `INSERT INTO order_items (id, order_id, product_id, quantity, unit_price, subtotal)
VALUES ('${itemId}', '${orderId}', '${productId}', ${s.qty}, ${s.unitPrice}, ${s.amount});\n`;
    });

    // Payment
    const payMethod = orderCount % 3 === 0 ? 'mobile_money' : orderCount % 5 === 0 ? 'bank_transfer' : 'cash';
    orderSQL_str += `INSERT INTO payments (id, order_id, amount, payment_method, status, paid_at)
VALUES ('${paymentId}', '${orderId}', ${totalAmount}, '${payMethod}', 'completed', '${orderDate}');\n`;

    orderSQL.push(orderSQL_str);
  });

  // Expenses for this day
  if (day.expenses.length > 0) {
    day.expenses.forEach(e => {
      const expId = uuid();
      const cat = e.name.trim().toLowerCase().replace(/\s+/g, ' ');
      orderSQL.push(`INSERT INTO daily_expenses (id, outlet_id, expense_date, category, amount, created_by_id)
VALUES ('${expId}', '${OUTLET_ID}', '${day.date}', '${cat.replace(/'/g, "''")}', ${e.amount}, '${ADMIN_ID}');\n`);
    });
  }
});

// Split orderSQL into chunks of ~100KB each
const MAX_CHUNK = 100000;
let currentChunk = '';
let chunkIdx = 1;

orderSQL.forEach(sql => {
  if (currentChunk.length + sql.length > MAX_CHUNK) {
    sqlParts.push(`-- CORRECTED HISTORICAL DATA - Part ${chunkIdx}\n${currentChunk}`);
    chunkIdx++;
    currentChunk = '';
  }
  currentChunk += sql;
});
if (currentChunk) {
  sqlParts.push(`-- CORRECTED HISTORICAL DATA - Part ${chunkIdx}\n${currentChunk}`);
}

// Write all parts
sqlParts.forEach((sql, i) => {
  const filename = `CORRECTED_DATA_PART${i}.sql`;
  fs.writeFileSync(path.join(__dirname, filename), sql);
  console.log(`${filename}: ${(sql.length / 1024).toFixed(1)}KB`);
});

console.log(`\nGenerated ${sqlParts.length} SQL files`);
console.log(`Total orders: ${orderCount}`);
console.log(`Total expense entries: ${dailySales.reduce((s, d) => s + d.expenses.length, 0)}`);
