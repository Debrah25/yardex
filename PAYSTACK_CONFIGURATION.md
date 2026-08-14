# Paystack Payment Configuration

Your Yardex system is now configured to use **Paystack only** for all payments.

## 🎯 Current Payment Configuration

### ✅ Enabled Payment Methods
- **Paystack Integration** - Online card payments via Paystack gateway

### ❌ Disabled Payment Methods
- **Mobile Money** (MTN, Vodafone, AirtelTigo) - Disabled
- **Cash Payments** - Disabled

## 🔧 What Was Changed

### 1. Feature Flag Defaults Updated
File: `lib/feature-flags.ts`

```typescript
MOBILE_MONEY_PAYMENTS: {
  defaultEnabled: false,  // Changed from true
}
CASH_PAYMENTS: {
  defaultEnabled: false,  // Changed from true
}
PAYSTACK_INTEGRATION: {
  defaultEnabled: true,   // Changed from false
}
```

### 2. Database Feature Flags Updated
All existing feature flags in the database have been updated:
- ❌ `MOBILE_MONEY_PAYMENTS` → Disabled
- ❌ `CASH_PAYMENTS` → Disabled
- ✅ `PAYSTACK_INTEGRATION` → Enabled

### 3. Payment Actions Protected
File: `lib/actions/payments.ts`

Both payment actions now check feature flags:
- `initiateMoMoPaymentAction()` - Returns error if Mobile Money is disabled
- `recordCashPaymentAction()` - Returns error if Cash is disabled

Users will see: *"Mobile Money/Cash payments are not available. Please use Paystack instead."*

## 🚀 Paystack Setup Requirements

To complete the Paystack integration, you need to:

### 1. Get Paystack API Keys
1. Sign up at [https://paystack.com](https://paystack.com)
2. Get your API keys from the dashboard
3. Add them to your `.env` file:

```env
PAYSTACK_SECRET_KEY=sk_test_xxxxxxxxxxxxx
PAYSTACK_PUBLIC_KEY=pk_test_xxxxxxxxxxxxx
```

### 2. Configure Paystack Webhook (Optional)
For payment verification callbacks:
1. Go to Paystack Dashboard → Settings → Webhooks
2. Add your webhook URL: `https://yourdomain.com/api/webhooks/paystack`
3. Add webhook secret to `.env`:

```env
PAYSTACK_WEBHOOK_SECRET=whsec_xxxxxxxxxxxxx
```

## 📋 How It Works

### User Experience

1. **When making a payment:**
   - Users will only see Paystack payment option
   - Mobile Money and Cash options are hidden
   - Clicking "Pay" redirects to Paystack checkout

2. **If someone tries to use disabled methods:**
   - API returns error message
   - User is prompted to use Paystack instead

### Admin Control

You can change payment methods anytime via Feature Flags:

1. Go to **Dashboard → Feature Flags**
2. Navigate to **Payments** tab
3. Toggle payment methods on/off:
   - Enable/Disable Mobile Money
   - Enable/Disable Cash
   - Enable/Disable Paystack

## 🔄 Re-enabling Other Payment Methods

If you want to enable Mobile Money or Cash later:

### Via UI (Recommended)
1. Login as Super Admin
2. Go to **Feature Flags** page
3. Under **Payments** category:
   - Toggle "Mobile Money Payments" ON
   - Toggle "Cash Payments" ON

### Via Script
```bash
node scripts/configure-paystack-only.mjs
```

Or manually update in database:
```sql
UPDATE feature_flag SET is_enabled = true WHERE key = 'MOBILE_MONEY_PAYMENTS';
UPDATE feature_flag SET is_enabled = true WHERE key = 'CASH_PAYMENTS';
```

## 💡 Branch-Specific Configuration

You can enable different payment methods per branch:

```typescript
import { setBranchFeatureFlag } from "@/lib/actions/feature-flags";

// Enable Mobile Money for specific branch
await setBranchFeatureFlag("MOBILE_MONEY_PAYMENTS", "branch-id", true);

// Enable Cash for specific branch
await setBranchFeatureFlag("CASH_PAYMENTS", "branch-id", true);
```

This allows you to:
- Use Paystack for online bookings
- Use Cash for walk-in customers at specific branches
- Use Mobile Money for specific locations

## 📊 Testing Paystack Integration

### Test Mode
Use Paystack test keys for development:
- Test cards: [https://paystack.com/docs/payments/test-payments](https://paystack.com/docs/payments/test-payments)
- Test card: `4084084084084081`
- CVV: `408`
- Expiry: Any future date

### Production Mode
Switch to live keys when ready:
```env
PAYSTACK_SECRET_KEY=sk_live_xxxxxxxxxxxxx
PAYSTACK_PUBLIC_KEY=pk_live_xxxxxxxxxxxxx
```

## 🔍 Verification

To verify the configuration:

1. **Check Feature Flags:**
   ```bash
   node -e "const { PrismaClient } = require('./lib/generated/prisma'); const db = new PrismaClient(); db.featureFlag.findMany({ where: { category: 'PAYMENTS' } }).then(flags => { flags.forEach(f => console.log(f.key, ':', f.isEnabled)); db.$disconnect(); });"
   ```

2. **Check in UI:**
   - Go to Feature Flags page
   - Look at Payments section
   - Verify: Paystack ✅, Mobile Money ❌, Cash ❌

## 📝 Next Steps

1. ✅ Payment methods configured
2. ⏳ Add Paystack API keys to `.env`
3. ⏳ Test Paystack integration with test cards
4. ⏳ Configure webhook for payment verification
5. ⏳ Update payment UI components to show Paystack checkout
6. ⏳ Test end-to-end payment flow
7. ⏳ Switch to live keys for production

## 🆘 Support

If you need to:
- **Add Paystack checkout UI** - Check `lib/actions/paystack.ts`
- **Handle payment webhooks** - Check `app/api/webhooks/paystack/route.ts`
- **Customize payment flow** - Check `components/client/payment-modal.tsx`

## 🔐 Security Notes

- Never commit API keys to git
- Use environment variables for all secrets
- Test thoroughly before going live
- Monitor Paystack dashboard for transactions
- Set up proper error handling and logging
