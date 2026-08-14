/**
 * Feature Flags Seed Script
 * Run this to initialize feature flags in the database
 */

import { PrismaClient } from "../lib/generated/prisma/index.js";
import { FEATURE_FLAG_DEFINITIONS } from "../lib/feature-flags.js";

const prisma = new PrismaClient();

async function seedFeatureFlags() {
  console.log("🚀 Seeding feature flags...");

  let created = 0;
  let updated = 0;
  let skipped = 0;

  for (const [key, definition] of Object.entries(FEATURE_FLAG_DEFINITIONS)) {
    try {
      const existing = await prisma.featureFlag.findUnique({
        where: { key },
      });

      if (existing) {
        // Update existing flag with new metadata
        await prisma.featureFlag.update({
          where: { key },
          data: {
            name: definition.name,
            description: definition.description,
            category: definition.category,
            isSystem: definition.isSystem,
          },
        });
        updated++;
        console.log(`✓ Updated: ${key}`);
      } else {
        // Create new flag
        await prisma.featureFlag.create({
          data: {
            key,
            name: definition.name,
            description: definition.description,
            isEnabled: definition.defaultEnabled,
            isSystem: definition.isSystem,
            category: definition.category,
          },
        });
        created++;
        console.log(`✓ Created: ${key} (enabled: ${definition.defaultEnabled})`);
      }
    } catch (error) {
      console.error(`✗ Error processing ${key}:`, error);
      skipped++;
    }
  }

  console.log("\n📊 Summary:");
  console.log(`   Created: ${created}`);
  console.log(`   Updated: ${updated}`);
  console.log(`   Skipped: ${skipped}`);
  console.log(`   Total: ${created + updated + skipped}`);
}

async function main() {
  try {
    await seedFeatureFlags();
    console.log("\n✅ Feature flags seeded successfully!");
  } catch (error) {
    console.error("\n❌ Error seeding feature flags:", error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

main();
