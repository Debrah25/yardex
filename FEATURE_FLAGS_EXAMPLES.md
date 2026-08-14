# Feature Flags - Usage Examples

This document provides practical examples of how to use feature flags in Yardex.

## Example 1: Conditionally Show Navigation Links

```typescript
// app/(dashboard)/layout.tsx
import { isFeatureEnabled } from "@/lib/services/feature-flags";

export default async function DashboardLayout({ children }) {
  const showLodging = await isFeatureEnabled("LODGING_MANAGEMENT");
  const showTrucks = await isFeatureEnabled("TRUCK_TICKETING");
  
  const navigation = [
    { name: "Dashboard", href: "/dashboard", icon: "dashboard" },
    showTrucks && { name: "Trucks", href: "/dashboard/trucks", icon: "truck" },
    showLodging && { name: "Lodging", href: "/dashboard/lodging", icon: "bed" },
  ].filter(Boolean);
  
  return <Sidebar navigation={navigation} />;
}
```

## Example 2: Feature-Gated Server Action

```typescript
// lib/actions/lodging.ts
"use server";

import { requireFeature } from "@/lib/services/feature-flags";
import { requireAuth } from "@/lib/rbac";

export async function createLodging(data: LodgingInput) {
  const { user } = await requireAuth();
  
  // This will throw an error if feature is disabled
  await requireFeature("LODGING_MANAGEMENT", user.branchId);
  
  // Create lodging...
  const lodging = await db.lodging.create({ data });
  
  return { success: true, data: lodging };
}
```

## Example 3: Conditional Dashboard Stats

```typescript
// app/(dashboard)/dashboard/page.tsx
import { isFeatureEnabled } from "@/lib/services/feature-flags";
import { TruckStats } from "@/components/truck-stats";
import { LodgingStats } from "@/components/lodging-stats";

export default async function DashboardPage() {
  const [showTrucks, showLodging] = await Promise.all([
    isFeatureEnabled("TRUCK_TICKETING"),
    isFeatureEnabled("LODGING_MANAGEMENT"),
  ]);
  
  return (
    <div className="grid gap-6">
      <h1>Dashboard</h1>
      
      {showTrucks && <TruckStats />}
      {showLodging && <LodgingStats />}
    </div>
  );
}
```

## Example 4: Client Component with Feature Gate

```typescript
// components/dashboard-overview.tsx
"use client";

import { FeatureGate } from "@/components/client/feature-gate";

export function DashboardOverview({ branchId }: { branchId: string }) {
  return (
    <div className="space-y-6">
      <h2>Overview</h2>
      
      <FeatureGate 
        feature="TRUCK_TICKETING" 
        branchId={branchId}
        fallback={<div>Truck ticketing is disabled for this branch</div>}
      >
        <TruckSection />
      </FeatureGate>
      
      <FeatureGate 
        feature="LODGING_MANAGEMENT" 
        branchId={branchId}
      >
        <LodgingSection />
      </FeatureGate>
    </div>
  );
}
```

## Example 5: Using the Hook

```typescript
// components/payment-form.tsx
"use client";

import { useFeatureFlag } from "@/hooks/use-feature-flag";

export function PaymentForm() {
  const { isEnabled: momoEnabled } = useFeatureFlag("MOBILE_MONEY_PAYMENTS");
  const { isEnabled: cashEnabled } = useFeatureFlag("CASH_PAYMENTS");
  
  return (
    <form>
      <h3>Payment Method</h3>
      
      {momoEnabled && (
        <div>
          <label>Mobile Money</label>
          <input type="radio" name="method" value="momo" />
        </div>
      )}
      
      {cashEnabled && (
        <div>
          <label>Cash</label>
          <input type="radio" name="method" value="cash" />
        </div>
      )}
    </form>
  );
}
```

## Example 6: Branch-Specific Features

```typescript
// lib/actions/bookings.ts
"use server";

import { isFeatureEnabledForBranch } from "@/lib/services/feature-flags";

export async function createBooking(data: BookingInput) {
  const { branchId, serviceType } = data;
  
  // Check if lodging is enabled for this branch
  if (serviceType === "LODGING" || serviceType === "BOTH") {
    const lodgingEnabled = await isFeatureEnabledForBranch(
      "LODGING_MANAGEMENT", 
      branchId
    );
    
    if (!lodgingEnabled) {
      return {
        success: false,
        error: "Lodging is not available at this branch",
      };
    }
  }
  
  // Create booking...
}
```

## Example 7: Multiple Feature Checks

```typescript
// lib/actions/reports.ts
"use server";

import { areAllFeaturesEnabled } from "@/lib/services/feature-flags";

export async function generateComprehensiveReport(branchId: string) {
  // Check if all required features are enabled
  const allEnabled = await areAllFeaturesEnabled(
    ["TRUCK_TICKETING", "LODGING_MANAGEMENT", "REPORTS_MODULE"],
    branchId
  );
  
  if (!allEnabled) {
    return {
      success: false,
      error: "Some required features are disabled",
    };
  }
  
  // Generate report with all data...
}
```

## Example 8: Conditional Notification Sending

```typescript
// lib/services/notifications.ts

import { isFeatureEnabled } from "@/lib/services/feature-flags";

export async function sendBookingNotification(booking: Booking) {
  const [whatsappEnabled, smsEnabled] = await Promise.all([
    isFeatureEnabled("WHATSAPP_NOTIFICATIONS"),
    isFeatureEnabled("SMS_NOTIFICATIONS"),
  ]);
  
  if (whatsappEnabled) {
    await sendWhatsApp(booking.driverPhone, message);
  }
  
  if (smsEnabled) {
    await sendSMS(booking.driverPhone, message);
  }
  
  if (!whatsappEnabled && !smsEnabled) {
    console.warn("No notification channels enabled");
  }
}
```

## Example 9: API Route Protection

```typescript
// app/api/webhooks/whatsapp/route.ts

import { isFeatureEnabled } from "@/lib/services/feature-flags";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  // Check if WhatsApp bot is enabled
  const botEnabled = await isFeatureEnabled("WHATSAPP_BOT");
  
  if (!botEnabled) {
    return NextResponse.json(
      { error: "WhatsApp bot is disabled" },
      { status: 503 }
    );
  }
  
  // Process webhook...
}
```

## Example 10: Gradual Feature Rollout

```typescript
// Migration script or admin action

import { 
  toggleFeatureFlag, 
  setBranchFeatureFlag 
} from "@/lib/actions/feature-flags";

async function rolloutNewFeature() {
  // Step 1: Feature is disabled globally
  await toggleFeatureFlag("NEW_FEATURE", false);
  
  // Step 2: Enable for pilot branch
  await setBranchFeatureFlag("NEW_FEATURE", "pilot-branch-id", true);
  
  // Monitor for 1 week...
  
  // Step 3: Enable for 50% of branches
  const branches = await getBranches();
  const halfBranches = branches.slice(0, Math.floor(branches.length / 2));
  
  for (const branch of halfBranches) {
    await setBranchFeatureFlag("NEW_FEATURE", branch.id, true);
  }
  
  // Monitor for 1 week...
  
  // Step 4: Enable globally
  await toggleFeatureFlag("NEW_FEATURE", true);
  
  // Step 5: Clean up branch overrides
  for (const branch of branches) {
    await removeBranchFeatureFlag("NEW_FEATURE", branch.id);
  }
}
```

## Example 11: Feature Flag in Middleware

```typescript
// middleware.ts (if you add one)

import { isFeatureEnabled } from "@/lib/services/feature-flags";
import { NextResponse } from "next/server";

export async function middleware(request: Request) {
  const url = new URL(request.url);
  
  // Block access to lodging routes if feature is disabled
  if (url.pathname.startsWith("/dashboard/lodging")) {
    const enabled = await isFeatureEnabled("LODGING_MANAGEMENT");
    
    if (!enabled) {
      return NextResponse.redirect(new URL("/dashboard", request.url));
    }
  }
  
  return NextResponse.next();
}
```

## Example 12: Testing with Feature Flags

```typescript
// tests/bookings.test.ts

import { toggleFeatureFlag } from "@/lib/actions/feature-flags";

describe("Booking System", () => {
  beforeEach(async () => {
    // Enable all features for testing
    await toggleFeatureFlag("BOOKING_SYSTEM", true);
    await toggleFeatureFlag("LODGING_MANAGEMENT", true);
  });
  
  it("should create lodging booking when feature is enabled", async () => {
    const result = await createBooking({
      serviceType: "LODGING",
      // ... other data
    });
    
    expect(result.success).toBe(true);
  });
  
  it("should reject lodging booking when feature is disabled", async () => {
    await toggleFeatureFlag("LODGING_MANAGEMENT", false);
    
    const result = await createBooking({
      serviceType: "LODGING",
      // ... other data
    });
    
    expect(result.success).toBe(false);
    expect(result.error).toContain("not available");
  });
});
```

## Tips

1. **Always provide fallbacks**: Use the `fallback` prop in `<FeatureGate>` for better UX
2. **Check early**: Validate feature flags at the start of functions
3. **Cache wisely**: The system caches for 1 minute - plan accordingly
4. **Test both states**: Always test with features on AND off
5. **Use TypeScript**: Feature flag keys are type-safe
6. **Document decisions**: Add comments explaining why features are gated
