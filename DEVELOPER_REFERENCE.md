# Developer Quick Reference Guide

## 🚀 Quick Commands

```bash
# Development
npm run dev              # Start dev server at localhost:3000
npm run build            # Build for production
npm start                # Run production build
npm run lint             # Check code quality
npm run type-check       # TypeScript validation

# Database
# Import schema in Supabase UI: Select all from DATABASE_SCHEMA.sql → Run

# Deployment
npm run build            # Then deploy dist/ folder
```

## 📁 File Organization

### Frontend Pages (User-Facing)
```
src/app/
├── page.tsx                    # Login page (/)
├── dashboard/
│   ├── page.tsx               # Main dashboard
│   ├── pos/page.tsx           # Point of Sale
│   ├── inventory/page.tsx      # Stock management
│   ├── orders/page.tsx        # Order tracking
│   └── reports/page.tsx       # Analytics
```

### Backend APIs
```
src/app/api/
├── auth/otp.ts                # Phone authentication
├── inventory/stock.ts         # Stock CRUD
├── orders/index.ts            # Order CRUD
└── payments/index.ts          # Payment processing
```

### Utilities & Types
```
src/lib/
├── supabase.ts                # Supabase client
├── auth.ts                    # Auth functions
├── inventory.ts               # Inventory logic
└── pricing.ts                 # Pricing calculations

src/types/
└── index.ts                   # All TypeScript interfaces
```

## 🔌 API Endpoints Reference

### Auth
```
POST /api/auth/otp
{
  "phone_number": "+260973903923",
  "action": "send" | "verify",
  "otp": "123456" // only for verify
}
```

### Inventory
```
GET /api/inventory/stock?product_id=xxx&outlet_id=yyy
POST /api/inventory/stock
{
  "product_id": "uuid",
  "outlet_id": "uuid",
  "quantity": 100,
  "unit_cost": 50
}
```

### Orders
```
POST /api/orders/index (Create)
GET /api/orders/index?order_id=xxx (Get)
PATCH /api/orders/index (Update status)
```

### Payments
```
POST /api/payments/index (Process payment)
GET /api/payments/index?order_id=xxx (Check payment)
```

## 🎨 CSS Classes

```html
<!-- Buttons -->
<button class="btn-primary">Primary Button</button>
<button class="btn-secondary">Secondary Button</button>

<!-- Cards -->
<div class="card">Card content</div>

<!-- Badges -->
<span class="badge badge-success">Success</span>
<span class="badge badge-warning">Warning</span>
<span class="badge badge-danger">Danger</span>

<!-- Forms -->
<input class="input-field" />
```

## 📊 Database Tables Quick Reference

| Table | Purpose | Key Fields |
|-------|---------|-----------|
| `users` | Staff/admin accounts | phone_number, role, outlet_id |
| `products` | Shirts inventory | type, color, size, price |
| `inventory_batches` | Stock batches (FIFO) | batch_code, quantity, unit_cost |
| `customers` | Buyers | phone_number, customer_type, wholesale_tier |
| `orders` | Transactions | order_number, status, total_amount |
| `payments` | Payment tracking | order_id, amount, status |

## 🛠️ Adding New Features

### Add a New Page
1. Create folder in `src/app/dashboard/`
2. Create `page.tsx` with export default component
3. Add link in sidebar navigation

### Add a New API Endpoint
1. Create file in `src/app/api/`
2. Export `POST`, `GET`, `PATCH`, `DELETE` functions
3. Return `NextResponse` (see existing examples)

### Add Database Table
1. Add SQL in `DATABASE_SCHEMA.sql`
2. Create TypeScript interface in `src/types/index.ts`
3. Add CRUD functions in `src/lib/`

### Add New Utility
1. Create file in `src/lib/`
2. Export functions
3. Import in components/pages as needed

## 🔐 Environment Variables

**Development (.env.local)**
```
NEXT_PUBLIC_SUPABASE_URL=http://localhost:54321
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGci...
```

**Production**
```
NEXT_PUBLIC_SUPABASE_URL=https://xxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGci...
SUPABASE_SERVICE_ROLE_KEY=eyJhbGci...
TWILIO_ACCOUNT_SID=ACxxx
TWILIO_AUTH_TOKEN=xxx
NEXT_PUBLIC_PESAPAL_CONSUMER_KEY=xxx
NEXT_PUBLIC_PESAPAL_CONSUMER_SECRET=xxx
```

## 🧪 Testing Checklist

- [ ] Can login with phone + OTP
- [ ] Can add product to POS cart
- [ ] Can create order
- [ ] Can update inventory
- [ ] Can view reports
- [ ] Can export PDF/Excel
- [ ] Can receive SMS notification
- [ ] Can receive WhatsApp message
- [ ] Payment succeeds in sandbox
- [ ] Receipt prints correctly

## 🚀 Deployment Checklist

- [ ] All API endpoints tested
- [ ] Database schema in Supabase
- [ ] Environment variables set
- [ ] `npm run build` succeeds
- [ ] No console errors
- [ ] Mobile responsive tested
- [ ] Security headers configured
- [ ] Backups enabled
- [ ] Monitoring setup
- [ ] Staff training complete

## 📝 Code Style

```typescript
// Good: Type everything
const getTotal = (items: CartItem[]): number => {
  return items.reduce((sum, item) => sum + item.price, 0)
}

// Good: Use meaningful names
const handleCheckout = async () => {}

// Good: Error handling
try {
  const data = await fetchData()
} catch (error) {
  console.error("Failed to fetch", error)
}

// Bad: No types
const getTotal = (items) => items.reduce((sum, i) => sum + i.price, 0)
```

## 🐛 Common Issues & Fixes

| Issue | Solution |
|-------|----------|
| Build fails | Run `npm install` again, check Node version |
| Port 3000 in use | `npx lsof -i :3000` then kill process |
| Styles not loading | Clear `.next/` folder, restart dev server |
| Database errors | Check Supabase connection, verify schema |
| OTP errors | Verify Twilio credentials in .env.local |

## 📚 Key Dependencies

- **next**: ^14.0.0 - React framework
- **react**: ^18.2.0 - UI library
- **@supabase/supabase-js**: ^2.38.0 - Backend
- **tailwindcss**: ^3.3.0 - Styling
- **lucide-react**: ^0.294.0 - Icons

## 🔗 Important Links

- Supabase Docs: https://supabase.com/docs
- Next.js Docs: https://nextjs.org/docs
- Tailwind Docs: https://tailwindcss.com/docs
- Twilio Docs: https://www.twilio.com/docs
- Pesapal API: https://pesapal.atlassian.net

---

**Last Updated**: April 12, 2026
**For Questions**: Check README.md or DEPLOYMENT_GUIDE.md
