# Apex Shirts Setup Checklist

## Pre-Deployment Tasks (Complete These First)

### Phase 1: Account Setup (30 minutes)
- [ ] Create Supabase account: https://supabase.com
- [ ] Create Twilio account: https://www.twilio.com
- [ ] Create Pesapal business account: https://pesapal.com
- [ ] Save all credentials in secure location (KeePass/Lastpass)

### Phase 2: Supabase Database (15 minutes)
- [ ] Create Supabase project
- [ ] Copy DATABASE_SCHEMA.sql contents
- [ ] Paste into Supabase SQL Editor
- [ ] Execute SQL script
- [ ] Verify all tables created successfully
- [ ] Copy project URL to notes
- [ ] Copy anon key to notes
- [ ] Copy service role key to notes

### Phase 3: Twilio Setup (10 minutes)
- [ ] Verify phone number in Twilio console
- [ ] Get Twilio phone number
- [ ] Enable WhatsApp messaging
- [ ] Copy Account SID to notes
- [ ] Copy Auth Token to notes
- [ ] Add Zambian phone numbers to whitelist

### Phase 4: Pesapal Setup (10 minutes)
- [ ] Complete Pesapal business verification
- [ ] Get Consumer Key
- [ ] Get Consumer Secret
- [ ] Test sandbox environment
- [ ] Switch to production credentials when ready

### Phase 5: Local Development (15 minutes)
- [ ] Clone/download project to APEX\APEX Web App
- [ ] npm install
- [ ] cp .env.local.example .env.local
- [ ] Fill in all environment variables
- [ ] npm run dev
- [ ] Test login at http://localhost:3000

### Phase 6: Testing (1 hour)
- [ ] Test phone + OTP login
- [ ] Test POS system with sample products
- [ ] Test inventory management
- [ ] Test order creation
- [ ] Test payment flow (sandbox)
- [ ] Test report generation

### Phase 7: Deployment (30 minutes)
Choose one:
- [ ] Deploy to Railway
- [ ] Deploy to Render
- [ ] Deploy to Vercel + Railway backend
See DEPLOYMENT_GUIDE.md for detailed steps

## Team Training Tasks

### For Admin/Owner
- [ ] Dashboard navigation
- [ ] Daily reconciliation process
- [ ] User management (adding staff)
- [ ] Report generation
- [ ] Backup procedures

### For Cashiers (Cairo Road & Katondo Street)
- [ ] Login with phone + OTP
- [ ] POS system walkthrough
- [ ] Processing cash transactions
- [ ] Processing mobile money
- [ ] Printing receipts
- [ ] Stock level checking

### For Customers
- [ ] Creating account with phone
- [ ] Placing orders online
- [ ] Tracking order status
- [ ] Receiving WhatsApp notifications
- [ ] Payment options

## Post-Launch Tasks

### Day 1
- [ ] Monitor for errors
- [ ] Test all payment methods
- [ ] Verify WhatsApp notifications sent
- [ ] Check database backups
- [ ] Admin training complete

### Week 1
- [ ] Staff training complete
- [ ] 100% transaction accuracy verified
- [ ] Daily reconciliation process refined
- [ ] Customer feedback collected

### Month 1
- [ ] Barcode scanning tested
- [ ] Stock forecasting setup
- [ ] Advanced analytics reviewed
- [ ] Performance optimization completed

## Critical Contacts & Links

### Apex Shirts
- Phone: 0973903923 / 0777600491 / 0972523096
- WhatsApp: https://chat.whatsapp.com/IKVWvnJldR4DcI0tHqF5FR
- Cairo Road: https://maps.app.goo.gl/ps4GYdaPE2SvyGUUA
- Katondo Street: https://maps.app.goo.gl/CFNEVWGpDwXGWkTbA

### Support Resources
- Supabase Docs: https://supabase.com/docs
- Twilio Docs: https://www.twilio.com/docs
- Pesapal Docs: https://pesapal.atlassian.net/wiki
- Next.js Docs: https://nextjs.org/docs

## Environment Variables Template

```bash
# Supabase
NEXT_PUBLIC_SUPABASE_URL=https://xxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...

# Twilio
TWILIO_ACCOUNT_SID=ACxxxxxxxxxxxxxxxxxxxxx
TWILIO_AUTH_TOKEN=xxxxxxxxxxxxxxxxxxxx
TWILIO_WHATSAPP_NUMBER=+1XXXXXXXXXX
TWILIO_SMS_NUMBER=+1XXXXXXXXXX

# Pesapal
NEXT_PUBLIC_PESAPAL_CONSUMER_KEY=xxxxx
NEXT_PUBLIC_PESAPAL_CONSUMER_SECRET=xxxxx
PESAPAL_API_URL=https://api.pesapal.com

# App
NODE_ENV=production
NEXT_PUBLIC_APP_URL=https://your-domain.com
```

## Troubleshooting Guide

### "Cannot connect to database"
1. Check SUPABASE_URL is correct
2. Verify anon key is valid
3. Test connection in Supabase dashboard
4. Check network connectivity

### "OTP not received"
1. Verify Twilio balance > $0.01
2. Check phone number format: +260...
3. Confirm phone added to whitelist
4. Test in Twilio console

### "Payment integration error"
1. Verify Pesapal credentials
2. Check if account is verified
3. Test in Pesapal sandbox first
4. Verify consumer key/secret match

## Success Indicators

✅ System is ready when:
- [ ] Users can login with phone + OTP
- [ ] POS creates transactions instantly
- [ ] Inventory updates in real-time
- [ ] Payments process correctly
- [ ] WhatsApp notifications sent
- [ ] Daily reports generate
- [ ] Database backups working
- [ ] All 6 staff can login
- [ ] Receipts print correctly
- [ ] System performance <2s response time

## Sign-Off

- [ ] Developer: Tested and verified  
- [ ] Admin: Trained and ready  
- [ ] Staff: Trained on POS system  
- [ ] Finance: Reconciliation process verified  
- [ ] Owner: Approved for launch  

---

**Project Status**: Ready for Deployment ✅
**Last Updated**: April 12, 2026
**Next Review**: After 1-week of operation
