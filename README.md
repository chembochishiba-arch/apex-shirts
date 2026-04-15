# Apex Shirts - Inventory & Order Management System

**Status**: MVP Development (7-Day Build)
**Last Updated**: April 12, 2026
**Version**: 1.0.0-beta

---

## 📋 Overview

Apex Shirts is a complete web-based inventory and order management system designed specifically for the Zambian fashion retail business. The system handles order placement, inventory management, daily reconciliation, and payment processing.

### Key Features
- ✅ **Phone + OTP Authentication** (Zambian phone numbers)
- ✅ **Point of Sale (POS) System** for walk-in transactions
- ✅ **Inventory Management** with FIFO tracking (batch-based)
- ✅ **Order Management** (retail, wholesale, POS)
- ✅ **Multi-outlet Support** (Cairo Road & Katondo Street)
- ✅ **Payment Processing** (Mobile Money + Cash)
- ✅ **Daily Reconciliation Reports** (PDF/Excel export)
- ✅ **WhatsApp Integration** (order notifications)
- ✅ **SMS Alerts** (low stock notifications)
- ✅ **Wholesale Pricing Tiers** (volume discounts)
- ✅ **Customer Database** (repeat purchase tracking)
- ✅ **Audit Logs** (transaction history)

---

## 🏗️ Project Structure

```
APEX Web App/
├── src/
│   ├── app/                          # Next.js app router
│   │   ├── api/                      # Backend APIs
│   │   │   ├── auth/                 # Authentication
│   │   │   ├── inventory/            # Inventory management
│   │   │   ├── orders/               # Order processing
│   │   │   └── payments/             # Payment handling
│   │   ├── dashboard/                # Main dashboard
│   │   │   ├── pos/                  # Point of Sale
│   │   │   ├── inventory/            # Stock management
│   │   │   ├── orders/               # Order management
│   │   │   └── reports/              # Analytics & reports
│   │   ├── page.tsx                  # Login page
│   │   ├── layout.tsx                # Root layout
│   │   └── globals.css               # Global styles
│   ├── components/                   # Reusable React components
│   ├── lib/                          # Utility functions
│   │   ├── supabase.ts               # Supabase client
│   │   ├── auth.ts                   # Auth utilities
│   │   ├── inventory.ts              # Inventory utilities
│   │   └── pricing.ts                # Pricing & discount logic
│   ├── types/                        # TypeScript types
│   └── hooks/                        # Custom React hooks
├── public/                           # Static files
├── DATABASE_SCHEMA.sql               # Supabase schema
├── DEPLOYMENT_GUIDE.md               # Deployment instructions
├── package.json                      # Dependencies
├── tsconfig.json                     # TypeScript config
├── tailwind.config.ts                # Tailwind CSS config
└── next.config.js                    # Next.js config
```

---

## 🚀 Quick Start

### Prerequisites
- Node.js 18+
- Supabase account (free tier works)
- npm or yarn

### Installation

```bash
# 1. Clone to workspace
cd "c:\Users\Chishiba Chembo\Downloads\Claude Projects\APEX\APEX Web App"

# 2. Install dependencies
npm install

# 3. Setup environment
cp .env.local.example .env.local
# Edit .env.local with your Supabase credentials

# 4. Setup database
# Go to DEPLOYMENT_GUIDE.md, Step 1

# 5. Run development server
npm run dev

# 6. Open browser
# Visit http://localhost:3000
```

---

## 🛠️ Technology Stack

| Layer | Technology | Purpose |
|-------|-----------|---------|
| **Frontend** | React 18 + Next.js 14 | Web UI framework |
| **Styling** | Tailwind CSS | Rapid UI development |
| **Backend** | Next.js API Routes | Server-side logic |
| **Database** | Supabase (PostgreSQL) | Data persistence |
| **Auth** | Supabase Auth + OTP | User authentication |
| **Payments** | Pesapal | Payment processing |
| **Notifications** | Twilio (SMS/WhatsApp) | Customer alerts |
| **Hosting** | Railway/Render/Vercel | Deployment |

---

## 📱 Key Features Detailed

### 1. Authentication
- **Phone-based login** using Zambian numbers (+260XXXXXXXXX)
- **OTP verification** via Twilio SMS (5-minute expiration)
- **Role-based access** (Admin, Cashier, Customer)
- **Two-factor authentication** for admin accounts

### 2. POS System
- **Walk-in transactions** with quick add-to-cart
- **Real-time stock checking** before purchase
- **Multiple payment methods** (Cash + Mobile Money)
- **Receipt printing** (thermal printer support)
- **Transaction history** and reconciliation

### 3. Inventory Management
- **FIFO (First-In-First-Out)** tracking via batch codes
- **Automatic batch generation** on stock receipt
- **Low stock alerts** (SMS/WhatsApp notifications)
- **Multi-outlet inventory** separation
- **Stock adjustments** for damaged/returned items
- **Barcode provision** for future scanning integration

### 4. Orders
- **Retail orders** (customer self-service)
- **Wholesale orders** (bulk purchases with discounts)
- **POS orders** (staff-created transactions)
- **Order tracking** (unique codes for customer follow-up)
- **Delivery management** (pickup vs. courier)

### 5. Payments
- **Mobile Money** (Airtel Money, MTN Money via Pesapal)
- **Cash on Delivery** option
- **Payment tracking** (pending, partial, paid)
- **Receipt generation** (email + WhatsApp)
- **Reconciliation** (daily cash vs. system)

### 6. Reports
- **Daily sales summary** by outlet
- **Top-selling products** analysis
- **Payment breakdown** (cash vs. mobile money)
- **Low stock alerts**
- **Customer purchase history**
- **Export options** (PDF, Excel)

---

## 🔐 Security

### Authentication & Authorization
- Supabase Auth with session management
- Phone-based OTP (not email-password)
- Role-based access control (RBAC)
- Audit logs for all transactions

### Data Protection
- HTTPS encryption (production)
- Sensitive data encryption at rest
- Secure credential storage (.env.local)
- Database backups (automatic + manual)

### Compliance
- GDPR-friendly (limited data collection)
- Zambian privacy requirements
- Tax compliance (VAT tracking)
- Transaction record keeping

---

## 💰 Pricing Structure

### Retail Prices (ZMK - Zambian Kwacha)
- **Round Neck**: K75
- **Golf Shirt**: K150
- **Kids Shirt**: K65
- **Caps**: K30

### Wholesale Tiers
| Tier | Quantity | Discount | Example Price (Round Neck) |
|------|----------|----------|---------------------------|
| Tier 1 | 25-99 | 10% | K67.50 |
| Tier 2 | 100-499 | 15% | K63.75 |
| Tier 3 | 500+ | 20% | K60 |

**Note**: Prices shown are ZMK. VAT is included but not displayed per Zambian convention.

---

## 📊 Database Schema Highlights

### Core Tables
- `users` - Staff & admin accounts (with phone + role)
- `outlets` - Store locations (Cairo Road, Katondo Street)
- `products` - Shirts, sizes, colors, prices
- `customers` - Buyer information & purchase history
- `orders` - Transaction records (retail, wholesale, POS)
- `payments` - Payment tracking & reconciliation
- `inventory_batches` - FIFO stock batches
- `inventory_movements` - Stock in/out tracking
- `audit_logs` - Transaction history

### Key Views
- `daily_sales_summary` - Quick sales reports
- `current_inventory_levels` - Real-time stock

---

## 🔄 Workflow Examples

### Walk-In Purchase (POS)
1. Cashier opens POS system
2. Scans products or selects manually
3. Customer pays (cash or mobile money)
4. Receipt printed
5. Stock updated automatically
6. Transaction recorded for daily reconciliation

### Online Order (Wholesale)
1. Customer places order via website
2. System calculates wholesale discount
3. Order confirmation sent via WhatsApp
4. Admin processes in dashboard
5. Payment collected (mobile money)
6. Delivery coordinated
7. Order marked delivered

### Daily Reconciliation
1. Admin opens Reports dashboard
2. Views: total sales, payment breakdown, low stock
3. Reconciles cash vs. system totals
4. Downloads PDF report
5. Exports Excel for accounting

---

## 🚀 Deployment

### Three Deployment Options

#### Option 1: Railway (Recommended)
- Cost: $5-10/month
- Setup: 5 minutes
- See: DEPLOYMENT_GUIDE.md, Step 5A

#### Option 2: Vercel (Frontend)
- Cost: FREE
- Backend: Separate Railway/Render
- Setup: 5 minutes

#### Option 3: Render
- Cost: $7+/month
- Full-stack
- Setup: 10 minutes

**See DEPLOYMENT_GUIDE.md for step-by-step instructions.**

---

## 📞 Support & Maintenance

### For Apex Shirts Team
- **Dashboard URL**: Will be provided post-deployment
- **Admin Email**: Will be setup during deployment
- **Mobile App**: PWA (Progressive Web App) - works on any smartphone
- **Support Email**: Support will be configured

### Common Issues

| Issue | Solution |
|-------|----------|
| OTP not received | Check Twilio balance & phone number format |
| Database connection error | Verify Supabase credentials in .env.local |
| Payment failed | Confirm Pesapal account is verified |
| Slow performance | Check database indexes (already configured) |

---

## 🔄 Maintenance Schedule

### Daily
- Monitor sales dashboard
- Check for failed orders
- Verify inventory alerts

### Weekly
- Review failed transactions
- Backup database (manual)
- Check low stock items

### Monthly
- Security audit
- Performance review
- Update product prices if needed
- Customer data review

---

## 📈 Future Enhancements

### Phase 2 (Week 3-4)
- [x] Barcode scanning support
- [x] Customer registration form
- [x] Staff training modules
- [ ] Loyalty program setup

### Phase 3 (Month 2)
- [ ] Stock forecasting (AI-powered)
- [ ] Supplier integration (automated PO)
- [ ] Advanced analytics dashboard
- [ ] Multi-language support (Bemba/Tonga)

### Phase 4 (Month 3-6)
- [ ] Mobile native app (React Native)
- [ ] In-app payment (integration with banks)
- [ ] Franchise management
- [ ] E-commerce marketplace

---

## 📄 License & Terms

**Internal Use Only** - Apex Shirts business system
**Development by**: AI Assistant
**Last Updated**: April 12, 2026
**Status**: MVP Ready for Testing

---

## 📞 Contact & Support

- **Primary**: Support@apexshirts.zm
- **Whatsapp**: https://chat.whatsapp.com/IKVWvnJldR4DcI0tHqF5FR
- **Locations**: 
  - Cairo Road: https://maps.app.goo.gl/ps4GYdaPE2SvyGUUA
  - Katondo Street: https://maps.app.goo.gl/CFNEVWGpDwXGWkTbA
- **Phone**: 0973903923 / 0777600491 / 0972523096

---

## 🎯 Quick Navigation

- **Setup**: See DEPLOYMENT_GUIDE.md
- **Database**: See DATABASE_SCHEMA.sql
- **API Docs**: See src/app/api/ files
- **Type Definitions**: See src/types/index.ts
- **Utilities**: See src/lib/
- **Environment**: Create .env.local from .env.local.example

---

**Ready to launch!** 🚀
