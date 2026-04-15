# Apex Shirts - Deployment & Setup Guide

## 🚀 Quick Start (7-Day Deployment)

### Prerequisites
- Node.js 18+ installed
- Supabase account (https://supabase.com)
- Twilio account for SMS/WhatsApp (https://www.twilio.com)
- Pesapal account for payments (https://pesapal.com)
- Git installed

---

## **STEP 1: Setup Supabase Database** (15 minutes)

### 1.1 Create Supabase Project
1. Go to https://supabase.com
2. Click "New Project" and create account if needed
3. Fill in project details:
   - Project name: `apex-shirts-prod`
   - Database password: Save securely
   - Region: Choose closest to Zambia (Europe/Frankfurt recommended for Africa)
4. Wait for project to initialize

### 1.2 Add Database Schema
1. In Supabase dashboard, go to **SQL Editor**
2. Click **New Query**
3. Copy and paste the entire contents of `DATABASE_SCHEMA.sql`
4. Click **Run**
5. Wait for completion ✓

### 1.3 Get Credentials
1. Go to **Settings → API**
2. Copy these values to your `.env.local`:
   ```
   NEXT_PUBLIC_SUPABASE_URL=your_project_url
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
   SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
   ```

### 1.4 Setup Authentication
1. Go to **Authentication → Providers**
2. Enable "Phone" auth:
   - Check "Enable Phone Auth"
   - Select SMS provider (see below)
3. Save

---

## **STEP 2: Configure SMS/OTP (Twilio)** (10 minutes)

### 2.1 Setup Twilio
1. Go to https://www.twilio.com
2. Create account and verify phone number
3. Get a Twilio phone number (+1 area code, then upgrade to support Zambia +260)
4. Go to **twilio.com/console** → Account SID and Auth Token
5. Add to `.env.local`:
   ```
   TWILIO_ACCOUNT_SID=your_account_sid
   TWILIO_AUTH_TOKEN=your_auth_token
   TWILIO_SMS_NUMBER=+1XXXXXXXXXX
   TWILIO_WHATSAPP_NUMBER=+1XXXXXXXXXX
   ```

### 2.2 Enable WhatsApp
1. In Twilio console, enable WhatsApp messaging
2. Use same IDs in `.env.local`
3. Test by sending a WhatsApp message to the number

---

## **STEP 3: Setup Payment Integration (Pesapal)** (10 minutes)

### 3.1 Pesapal Account
1. Go to https://pesapal.com and register
2. Complete business verification
3. In dashboard, get:
   - Consumer Key
   - Consumer Secret
4. Add to `.env.local`:
   ```
   NEXT_PUBLIC_PESAPAL_CONSUMER_KEY=your_key
   NEXT_PUBLIC_PESAPAL_CONSUMER_SECRET=your_secret
   PESAPAL_API_URL=https://api.pesapal.com
   ```

---

## **STEP 4: Install & Run Locally** (10 minutes)

### 4.1 Clone/Setup
```bash
cd "c:\Users\Chishiba Chembo\Downloads\Claude Projects\APEX\APEX Web App"
npm install
```

### 4.2 Create .env.local
Copy `.env.local.example` to `.env.local` and fill in all credentials from steps 1-3

### 4.3 Run Development
```bash
npm run dev
```
Access at http://localhost:3000

### 4.4 Test
- Try login with phone number
- Verify OTP is sent (check Twilio logs)
- Test creating an order

---

## **STEP 5: Deploy to Production** (Choose one)

### Option A: **Railway (Recommended - Cheapest, $5+/month)**

1. Go to https://railway.app
2. Create account with GitHub
3. Connect to repository or upload project
4. Set environment variables (from `.env.local`)
5. Deploy ✓

### Option B: **Vercel (Frontend only, FREE)**

1. Go to https://vercel.com
2. Connect GitHub repository
3. Set environment variables
4. Deploy ✓

### Option C: **Render (Backend, $7+/month)**

1. Go to https://render.com
2. Create new Web Service
3. Connect GitHub
4. Configure build: `npm run build`
5. Start command: `npm run start`
6. Add environment variables
7. Deploy ✓

---

## **STEP 6: Backup & Disaster Recovery**

### Cloud Backup (Automatic)
- Supabase automatically backs up database daily
- Access via Settings → Backups

### Local Backup Strategy
1. Schedule daily exports:
   ```bash
   # Add to cron (Windows Task Scheduler)
   @daily pgdump connection_string > backup_$(date).sql
   ```
2. Store encrypted backup to USB/external drive weekly
3. Test restore procedure monthly

### IMPORTANT: Disaster Recovery
- Document all credentials in secure location (KeePass, Lastpass)
- Test database restore quarterly
- Keep phone list of Apex Shirts staff with access

---

## **STEP 7: Monitoring & Maintenance**

### Daily
- Check Apex Shirts dashboard for errors
- Monitor sales reports
- Check low stock alerts

### Weekly
- Review white list (Twilio/Pesapal)
- Check for failed payments
- Backup database

### Monthly
- Review analytics
- Test payment processing
- Update products/prices if needed
- Security audit

---

## **API Endpoints Reference**

### Authentication
```
POST /api/auth/otp
Body: { phone_number, action: "send" | "verify", otp? }
```

### Inventory
```
GET /api/inventory/stock?product_id=X&outlet_id=Y
POST /api/inventory/stock
Body: { product_id, outlet_id, quantity, unit_cost, batch_code? }
```

### Orders
```
POST /api/orders/index
GET /api/orders/index?order_id=X
PATCH /api/orders/index
Body: { order_id, status?, payment_status? }
```

### Payments
```
POST /api/payments/index
GET /api/payments/index?payment_id=X|order_id=Y
```

---

## **Troubleshooting**

### "OTP not received"
- Check Twilio balance
- Verify phone number format: +260XXXXXXXXX
- Allow SMS in backend logs

### "Database connection error"
- Verify NEXT_PUBLIC_SUPABASE_URL and keys
- Check Supabase project status
- Test connection in Supabase dashboard

### "Payment failed"
- Check Pesapal account is verified
- Verify consumer key/secret
- Check phone number is ZM-based (+260)

### "Slow performance"
- Add database indexes (done via schema)
- Enable caching in Supabase
- Consider CDN for static assets

---

## **Security Checklist**

- [x] HTTPS only (handled by hosting provider)
- [x] OTP expiration (5 minutes)
- [x] Secure password hashing (Supabase Auth)
- [x] Audit logs enabled
- [x] 2FA for admin (implement in settings)
- [x] Data backup strategy
- [x] Encrypted sensitive data
- [ ] Implement rate limiting
- [ ] Setup DDoS protection
- [ ] Regular security audits

---

## **Support & Contacts**

- **Apex Shirts Support**: Support@apexshirts.zm
- **Twilio Support**: https://www.twilio.com/help
- **Supabase Support**: https://supabase.com/support
- **Pesapal Support**: https://pesapal.com/support

---

## **Next Steps After Launch**

1. **Week 2**: Train staff on POS system
2. **Week 3**: Go live with inventory management
3. **Week 4**: Enable online ordering for customers
4. **Month 2**: Implement barcode scanning
5. **Month 3**: Add stock forecasting analytics

---

**Last Updated**: April 12, 2026
**Status**: Ready for deployment
