# Feature Flags Setup Guide

Quick guide to get the feature flag system up and running.

## Step 1: Update Database Schema

Run the Prisma migration to add the feature flag tables:

```bash
npx prisma generate
npx prisma db push
```

This will create:
- `feature_flag` table - System-wide feature flags
- `branch_feature_flag` table - Branch-specific overrides

## Step 2: Initialize Feature Flags

Run the seed script to populate the database with all available feature flags:

```bash
npm run db:seed-flags
```

This will create all 21 feature flags defined in the system.

## Step 3: Access Feature Flags Management

1. Start your development server:
   ```bash
   npm run dev
   ```

2. Login as a **Super Admin** user

3. Navigate to **Feature Flags** in the sidebar (new menu item)

4. You'll see all features organized by category:
   - Operations
   - Payments
   - Notifications
   - Analytics
   - Integrations
   - General

## Step 4: Configure Your Features

### Enable/Disable System-Wide

Toggle any feature on/off using the switches in the UI. Changes take effect immediately (with 1-minute cache).

### Set Branch-Specific Overrides

Currently, branch overrides can be set via server actions. UI for branch overrides can be added to the branches page if needed.

```typescript
import { setBranchFeatureFlag } from "@/lib/actions/feature-flags";

// Enable lodging for specific branch
await setBranchFeatureFlag("LODGING_MANAGEMENT", branchId, true);
```

## Default Feature States

By default, most features are **enabled**:

### Enabled by Default
- ✅ Truck Ticketing
- ✅ Lodging Management
- ✅ Booking System
- ✅ Driver Management
- ✅ Mobile Money Payments
- ✅ Cash Payments
- ✅ WhatsApp/SMS/Email Notifications
- ✅ Dashboard Analytics
- ✅ Reports Module

### Disabled by Default
- ❌ Vision AI
- ❌ ANPR System
- ❌ Paystack Integration (requires setup)

## Quick Test

To test the feature flag system:

1. Go to Feature Flags page
2. Disable "Lodging Management"
3. Navigate to Dashboard
4. The Lodging menu item should disappear (if you've integrated it)
5. Re-enable it and refresh - it should reappear

## Integration Examples

### Hide Navigation Items

```typescript
// app/(dashboard)/layout.tsx
const showLodging = await isFeatureEnabled("LODGING_MANAGEMENT");

const navigation = [
  // ... other items
  showLodging && { name: "Lodging", href: "/dashboard/lodging", icon: "bed" },
].filter(Boolean);
```

### Protect Routes

```typescript
// app/(dashboard)/dashboard/lodging/page.tsx
import { requireFeature } from "@/lib/services/feature-flags";

export default async function LodgingPage() {
  await requireFeature("LODGING_MANAGEMENT");
  // ... rest of page
}
```

### Client Components

```typescript
import { FeatureGate } from "@/components/client/feature-gate";

<FeatureGate feature="LODGING_MANAGEMENT">
  <LodgingSection />
</FeatureGate>
```

## Troubleshooting

### "Feature not found" error
Run: `npm run db:seed-flags`

### Changes not taking effect
Wait 60 seconds (cache TTL) or restart the server

### Permission denied
Only Super Admins can manage feature flags

### Prisma client errors
Run: `npx prisma generate`

## Next Steps

1. Review `FEATURE_FLAGS.md` for complete documentation
2. Check `FEATURE_FLAGS_EXAMPLES.md` for usage examples
3. Start integrating feature flags into your routes and components
4. Use feature flags to control rollout of new features

## Available Features

| Feature | Key | Category | Default |
|---------|-----|----------|---------|
| Truck Ticketing | `TRUCK_TICKETING` | Operations | ✅ |
| Lodging Management | `LODGING_MANAGEMENT` | Operations | ✅ |
| Booking System | `BOOKING_SYSTEM` | Operations | ✅ |
| Driver Management | `DRIVER_MANAGEMENT` | Operations | ✅ |
| Overstay Detection | `OVERSTAY_DETECTION` | Operations | ✅ |
| Mobile Money | `MOBILE_MONEY_PAYMENTS` | Payments | ✅ |
| Cash Payments | `CASH_PAYMENTS` | Payments | ✅ |
| Paystack | `PAYSTACK_INTEGRATION` | Payments | ❌ |
| Payment Receipts | `PAYMENT_RECEIPTS` | Payments | ✅ |
| WhatsApp | `WHATSAPP_NOTIFICATIONS` | Notifications | ✅ |
| SMS | `SMS_NOTIFICATIONS` | Notifications | ✅ |
| Email | `EMAIL_NOTIFICATIONS` | Notifications | ✅ |
| WhatsApp Bot | `WHATSAPP_BOT` | Notifications | ✅ |
| Dashboard Analytics | `DASHBOARD_ANALYTICS` | Analytics | ✅ |
| Reports | `REPORTS_MODULE` | Analytics | ✅ |
| Audit Logs | `AUDIT_LOGS` | Analytics | ✅ |
| Vision AI | `VISION_AI` | Integrations | ❌ |
| ANPR | `ANPR_SYSTEM` | Integrations | ❌ |
| Multi-Branch | `MULTI_BRANCH` | General | ✅ |
| QR Codes | `QR_CODE_GENERATION` | General | ✅ |
| Online Booking | `ONLINE_BOOKING_PORTAL` | General | ✅ |
