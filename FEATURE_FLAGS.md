# Feature Flags System

A comprehensive feature flag system for Yardex that allows you to enable/disable features at both system-wide and branch-specific levels.

## Overview

The feature flag system provides:
- **System-wide flags**: Control features across all branches
- **Branch-specific overrides**: Enable/disable features for specific branches
- **In-memory caching**: 1-minute cache for performance
- **Real-time updates**: Changes take effect immediately (after cache expires)
- **UI Management**: Easy-to-use interface for super admins

## Available Features

### Operations
- `TRUCK_TICKETING` - Truck entry/exit tracking and ticketing system
- `LODGING_MANAGEMENT` - Driver lodging and room management features
- `BOOKING_SYSTEM` - Booking creation and management
- `DRIVER_MANAGEMENT` - Driver profiles, blacklist, and loyalty features
- `OVERSTAY_DETECTION` - Automatically detect and charge for overstays

### Payments
- `MOBILE_MONEY_PAYMENTS` - MTN, Vodafone, and AirtelTigo mobile money
- `CASH_PAYMENTS` - Cash payment processing
- `PAYSTACK_INTEGRATION` - Paystack payment gateway
- `PAYMENT_RECEIPTS` - Generate and send payment receipts

### Notifications
- `WHATSAPP_NOTIFICATIONS` - Send notifications via WhatsApp
- `SMS_NOTIFICATIONS` - Send notifications via SMS
- `EMAIL_NOTIFICATIONS` - Send notifications via email
- `WHATSAPP_BOT` - WhatsApp bot for bookings and queries

### Analytics & Reports
- `DASHBOARD_ANALYTICS` - Show analytics and metrics on dashboard
- `REPORTS_MODULE` - Comprehensive reporting features
- `AUDIT_LOGS` - Track all system actions for compliance

### Integrations
- `VISION_AI` - AI-powered camera vision features
- `ANPR_SYSTEM` - Automatic Number Plate Recognition

### General
- `MULTI_BRANCH` - Multi-branch operations
- `QR_CODE_GENERATION` - Generate QR codes for bookings and tickets
- `ONLINE_BOOKING_PORTAL` - Public online booking portal

## Setup

### 1. Run Database Migration

```bash
npx prisma db push
```

### 2. Initialize Feature Flags

```bash
npm run db:seed-flags
```

Or from the UI:
1. Login as Super Admin
2. Navigate to **Feature Flags** in the sidebar
3. Click **Initialize Feature Flags**

## Usage

### In Server Actions

```typescript
import { requireFeature, isFeatureEnabled } from "@/lib/services/feature-flags";

// Require feature to be enabled (throws error if not)
export async function createLodging(data: LodgingInput) {
  await requireFeature("LODGING_MANAGEMENT");
  // ... rest of the code
}

// Check if feature is enabled
export async function getFeatures() {
  const lodgingEnabled = await isFeatureEnabled("LODGING_MANAGEMENT");
  
  if (lodgingEnabled) {
    // Include lodging data
  }
}

// Check for specific branch
export async function getBranchFeatures(branchId: string) {
  const enabled = await isFeatureEnabledForBranch("TRUCK_TICKETING", branchId);
  return { truckTicketing: enabled };
}
```

### In React Components

```typescript
import { FeatureGate } from "@/components/client/feature-gate";
import { useFeatureFlag } from "@/hooks/use-feature-flag";

// Using FeatureGate component
export function MyComponent() {
  return (
    <FeatureGate 
      feature="LODGING_MANAGEMENT"
      fallback={<div>Lodging feature is disabled</div>}
    >
      <LodgingSection />
    </FeatureGate>
  );
}

// Using the hook
export function MyComponent({ branchId }: { branchId: string }) {
  const { isEnabled, loading } = useFeatureFlag("TRUCK_TICKETING", branchId);
  
  if (loading) return <Spinner />;
  
  return (
    <div>
      {isEnabled && <TruckSection />}
    </div>
  );
}

// Higher-order component
const LodgingPage = withFeatureGate(
  LodgingPageComponent,
  "LODGING_MANAGEMENT",
  <div>Lodging is not available</div>
);
```

### In Server Components

```typescript
import { isFeatureEnabled } from "@/lib/services/feature-flags";

export default async function DashboardPage() {
  const showLodging = await isFeatureEnabled("LODGING_MANAGEMENT");
  const showTrucks = await isFeatureEnabled("TRUCK_TICKETING");
  
  return (
    <div>
      {showTrucks && <TruckStats />}
      {showLodging && <LodgingStats />}
    </div>
  );
}
```

## Management

### Via UI (Recommended)

1. Login as **Super Admin**
2. Navigate to **Feature Flags** in the sidebar
3. Toggle features on/off by category
4. Changes take effect immediately (with 1-minute cache)

### Via Server Actions

```typescript
import { 
  toggleFeatureFlag, 
  setBranchFeatureFlag 
} from "@/lib/actions/feature-flags";

// Toggle system-wide
await toggleFeatureFlag("LODGING_MANAGEMENT", true);

// Set branch-specific override
await setBranchFeatureFlag("TRUCK_TICKETING", branchId, false);

// Remove branch override (use system default)
await removeBranchFeatureFlag("TRUCK_TICKETING", branchId);
```

## Branch-Specific Overrides

Branch overrides take precedence over system-wide settings:

1. **System flag OFF, Branch override ON** → Feature is **enabled** for that branch
2. **System flag ON, Branch override OFF** → Feature is **disabled** for that branch
3. **No branch override** → Uses system-wide setting

Example:
```typescript
// Disable lodging system-wide but enable for specific branch
await toggleFeatureFlag("LODGING_MANAGEMENT", false);
await setBranchFeatureFlag("LODGING_MANAGEMENT", "branch-123", true);

// Result:
// - Branch 123: Lodging ENABLED
// - All other branches: Lodging DISABLED
```

## Adding New Feature Flags

### 1. Define the Feature

Edit `lib/feature-flags.ts`:

```typescript
export const FEATURE_FLAGS = {
  // ... existing flags
  MY_NEW_FEATURE: "MY_NEW_FEATURE",
} as const;

export const FEATURE_FLAG_DEFINITIONS = {
  // ... existing definitions
  MY_NEW_FEATURE: {
    name: "My New Feature",
    description: "Description of what this feature does",
    category: "OPERATIONS", // or PAYMENTS, NOTIFICATIONS, etc.
    isSystem: false, // true = system-wide only, false = can override per branch
    defaultEnabled: false, // default state when created
  },
};
```

### 2. Run Seed Script

```bash
npm run db:seed-flags
```

Or click **Re-initialize** in the Feature Flags UI.

### 3. Use in Your Code

```typescript
import { requireFeature } from "@/lib/services/feature-flags";

export async function myNewFeature() {
  await requireFeature("MY_NEW_FEATURE");
  // Your feature code here
}
```

## Performance

- **Caching**: Feature flags are cached in memory for 1 minute
- **Database queries**: Only made when cache expires
- **Cache invalidation**: Automatic on updates via UI or server actions

## Best Practices

1. **Use descriptive names**: Make feature flag names clear and self-explanatory
2. **Document features**: Add good descriptions in `FEATURE_FLAG_DEFINITIONS`
3. **Start disabled**: New features should default to `false` during development
4. **Test both states**: Always test your code with the feature both on and off
5. **Clean up**: Remove feature flags once features are stable and fully rolled out
6. **Branch overrides**: Use sparingly for testing or gradual rollouts

## Example: Gradual Rollout

```typescript
// 1. Create feature disabled by default
// 2. Test in development
// 3. Enable for pilot branch
await setBranchFeatureFlag("NEW_FEATURE", "pilot-branch-id", true);

// 4. Monitor and fix issues
// 5. Enable for more branches
await setBranchFeatureFlag("NEW_FEATURE", "branch-2-id", true);
await setBranchFeatureFlag("NEW_FEATURE", "branch-3-id", true);

// 6. Once stable, enable system-wide
await toggleFeatureFlag("NEW_FEATURE", true);

// 7. Remove branch overrides
await removeBranchFeatureFlag("NEW_FEATURE", "pilot-branch-id");
// ... remove others
```

## Troubleshooting

### Feature not updating immediately
- Cache has 1-minute TTL
- Wait 60 seconds or restart the server

### Feature flag not found
- Run `npm run db:seed-flags` to initialize
- Check spelling in `FEATURE_FLAGS` constant

### Permission denied
- Only Super Admins can manage feature flags
- Check user role in database

### Branch override not working
- Verify branch ID is correct
- Check that feature `isSystem` is `false`
- System-level flags cannot have branch overrides

## API Reference

### Service Functions

- `isFeatureEnabled(key)` - Check if feature is enabled globally
- `isFeatureEnabledForBranch(key, branchId)` - Check for specific branch
- `requireFeature(key, branchId?)` - Throw error if feature disabled
- `getEnabledFeatures(branchId?)` - Get all enabled features
- `clearFeatureFlagCache(key?, branchId?)` - Clear cache

### Server Actions

- `getFeatureFlags()` - Get all feature flags with overrides
- `toggleFeatureFlag(key, isEnabled)` - Toggle system-wide
- `setBranchFeatureFlag(key, branchId, isEnabled)` - Set branch override
- `removeBranchFeatureFlag(key, branchId)` - Remove branch override
- `initializeFeatureFlagsAction()` - Initialize all flags

### React Hooks

- `useFeatureFlag(key, branchId?)` - Hook for checking single feature
- `useFeatureFlags(keys, branchId?)` - Hook for checking multiple features

### Components

- `<FeatureGate>` - Conditionally render based on feature flag
- `withFeatureGate()` - HOC for feature-gated components
