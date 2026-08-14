# Feature Flags - Quick Start

## What You Get

A complete feature flag system that lets you turn features on/off:
- ✅ **21 pre-defined features** covering all major modules
- ✅ **System-wide toggles** - Control features globally
- ✅ **Branch-specific overrides** - Enable/disable per branch
- ✅ **UI Management** - Easy toggle interface for admins
- ✅ **Performance optimized** - 1-minute in-memory cache
- ✅ **Type-safe** - Full TypeScript support

## 3-Step Setup

### 1️⃣ Update Database
```bash
npx prisma generate
npx prisma db push
```

### 2️⃣ Initialize Flags
```bash
npm run db:seed-flags
```

### 3️⃣ Access UI
1. Login as Super Admin
2. Click "Feature Flags" in sidebar
3. Toggle features on/off

## Usage Examples

### Server Component
```typescript
import { isFeatureEnabled } from "@/lib/services/feature-flags";

export default async function Page() {
  const enabled = await isFeatureEnabled("LODGING_MANAGEMENT");
  return enabled ? <LodgingSection /> : null;
}
```

### Client Component
```typescript
import { FeatureGate } from "@/components/client/feature-gate";

export function MyComponent() {
  return (
    <FeatureGate feature="LODGING_MANAGEMENT">
      <LodgingSection />
    </FeatureGate>
  );
}
```

### Server Action
```typescript
import { requireFeature } from "@/lib/services/feature-flags";

export async function createLodging(data) {
  await requireFeature("LODGING_MANAGEMENT");
  // ... rest of code
}
```

## Key Features to Toggle

**Turn OFF during development:**
- `LODGING_MANAGEMENT` - Disable lodging module
- `TRUCK_TICKETING` - Disable truck tracking
- `WHATSAPP_BOT` - Disable WhatsApp automation
- `MOBILE_MONEY_PAYMENTS` - Disable MoMo payments

**Turn ON when ready:**
- `VISION_AI` - Enable camera vision (V2)
- `ANPR_SYSTEM` - Enable plate recognition (V2)
- `PAYSTACK_INTEGRATION` - Enable Paystack payments

## Files Created

```
lib/
  ├── feature-flags.ts              # Feature definitions
  ├── services/feature-flags.ts     # Core service with caching
  └── actions/feature-flags.ts      # Server actions

components/client/
  ├── feature-gate.tsx              # React component
  └── feature-flags-manager.tsx     # Admin UI

hooks/
  └── use-feature-flag.ts           # React hook

app/(dashboard)/dashboard/
  └── feature-flags/page.tsx        # Management page

prisma/
  ├── schema.prisma                 # Updated with 2 new models
  └── seed-feature-flags.ts         # Seed script

Documentation/
  ├── FEATURE_FLAGS.md              # Complete guide
  ├── FEATURE_FLAGS_EXAMPLES.md     # Code examples
  └── SETUP_FEATURE_FLAGS.md        # Setup instructions
```

## Next Steps

1. ✅ Run the 3-step setup above
2. 📖 Read `FEATURE_FLAGS.md` for full documentation
3. 💡 Check `FEATURE_FLAGS_EXAMPLES.md` for usage patterns
4. 🔧 Start integrating flags into your routes/components
5. 🚀 Use flags to control feature rollouts

## Common Use Cases

### Gradual Rollout
1. Create feature disabled by default
2. Enable for 1 pilot branch
3. Monitor and fix issues
4. Enable for more branches
5. Enable system-wide when stable

### Development Control
- Disable incomplete features in production
- Enable experimental features only in dev
- Test with features on/off

### Branch-Specific Features
- Enable premium features for specific branches
- Disable features for branches without equipment
- A/B test features across branches

## Support

- Full docs: `FEATURE_FLAGS.md`
- Examples: `FEATURE_FLAGS_EXAMPLES.md`
- Setup help: `SETUP_FEATURE_FLAGS.md`
