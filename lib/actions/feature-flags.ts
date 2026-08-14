"use server";

/**
 * Feature Flags Server Actions
 * Handles feature flag management operations
 */

import { db } from "@/lib/db";
import { requireSuperAdmin, requireAuth } from "@/lib/rbac";
import { revalidatePath } from "next/cache";
import type { ActionResult } from "@/lib/types";
import { FEATURE_FLAG_DEFINITIONS, type FeatureFlagKey } from "@/lib/feature-flags";
import { clearFeatureFlagCache, initializeFeatureFlags } from "@/lib/services/feature-flags";

interface FeatureFlagWithOverrides {
  id: string;
  key: string;
  name: string;
  description: string | null;
  isEnabled: boolean;
  isSystem: boolean;
  category: string;
  createdAt: Date;
  updatedAt: Date;
  branchOverrides: {
    id: string;
    branchId: string;
    isEnabled: boolean;
    branch: {
      id: string;
      name: string;
    };
  }[];
}

/**
 * Get all feature flags
 */
export async function getFeatureFlags(): Promise<ActionResult<FeatureFlagWithOverrides[]>> {
  try {
    await requireAuth();

    const flags = await db.featureFlag.findMany({
      include: {
        branchOverrides: {
          include: {
            branch: {
              select: {
                id: true,
                name: true,
              },
            },
          },
        },
      },
      orderBy: [
        { category: "asc" },
        { name: "asc" },
      ],
    });

    return { success: true, data: flags };
  } catch (error) {
    console.error("[FeatureFlags] Error fetching feature flags:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to fetch feature flags",
    };
  }
}

/**
 * Toggle a feature flag globally
 */
export async function toggleFeatureFlag(
  featureKey: FeatureFlagKey,
  isEnabled: boolean
): Promise<ActionResult<{ key: string; isEnabled: boolean }>> {
  try {
    await requireSuperAdmin();

    const flag = await db.featureFlag.upsert({
      where: { key: featureKey },
      update: { isEnabled },
      create: {
        key: featureKey,
        name: FEATURE_FLAG_DEFINITIONS[featureKey].name,
        description: FEATURE_FLAG_DEFINITIONS[featureKey].description,
        isEnabled,
        isSystem: FEATURE_FLAG_DEFINITIONS[featureKey].isSystem,
        category: FEATURE_FLAG_DEFINITIONS[featureKey].category,
      },
    });

    clearFeatureFlagCache(featureKey);
    revalidatePath("/dashboard/settings");

    return {
      success: true,
      data: { key: flag.key, isEnabled: flag.isEnabled },
    };
  } catch (error) {
    console.error("[FeatureFlags] Error toggling feature flag:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to toggle feature flag",
    };
  }
}

/**
 * Set branch-specific feature flag override
 */
export async function setBranchFeatureFlag(
  featureKey: FeatureFlagKey,
  branchId: string,
  isEnabled: boolean
): Promise<ActionResult<{ branchId: string; featureKey: string; isEnabled: boolean }>> {
  try {
    await requireSuperAdmin();

    // Ensure the feature flag exists
    const featureFlag = await db.featureFlag.upsert({
      where: { key: featureKey },
      update: {},
      create: {
        key: featureKey,
        name: FEATURE_FLAG_DEFINITIONS[featureKey].name,
        description: FEATURE_FLAG_DEFINITIONS[featureKey].description,
        isEnabled: FEATURE_FLAG_DEFINITIONS[featureKey].defaultEnabled,
        isSystem: FEATURE_FLAG_DEFINITIONS[featureKey].isSystem,
        category: FEATURE_FLAG_DEFINITIONS[featureKey].category,
      },
    });

    // Create or update branch override
    const override = await db.branchFeatureFlag.upsert({
      where: {
        branchId_featureFlagId: {
          branchId,
          featureFlagId: featureFlag.id,
        },
      },
      update: { isEnabled },
      create: {
        branchId,
        featureFlagId: featureFlag.id,
        isEnabled,
      },
    });

    clearFeatureFlagCache(featureKey, branchId);
    revalidatePath("/dashboard/settings");
    revalidatePath("/dashboard/branches");

    return {
      success: true,
      data: { branchId, featureKey, isEnabled: override.isEnabled },
    };
  } catch (error) {
    console.error("[FeatureFlags] Error setting branch feature flag:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to set branch feature flag",
    };
  }
}

/**
 * Remove branch-specific feature flag override
 */
export async function removeBranchFeatureFlag(
  featureKey: FeatureFlagKey,
  branchId: string
): Promise<ActionResult<{ branchId: string; featureKey: string }>> {
  try {
    await requireSuperAdmin();

    const featureFlag = await db.featureFlag.findUnique({
      where: { key: featureKey },
    });

    if (!featureFlag) {
      return { success: false, error: "Feature flag not found" };
    }

    await db.branchFeatureFlag.deleteMany({
      where: {
        branchId,
        featureFlagId: featureFlag.id,
      },
    });

    clearFeatureFlagCache(featureKey, branchId);
    revalidatePath("/dashboard/settings");
    revalidatePath("/dashboard/branches");

    return {
      success: true,
      data: { branchId, featureKey },
    };
  } catch (error) {
    console.error("[FeatureFlags] Error removing branch feature flag:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to remove branch feature flag",
    };
  }
}

/**
 * Get feature flags for a specific branch
 */
export async function getBranchFeatureFlags(
  branchId: string
): Promise<ActionResult<FeatureFlagWithOverrides[]>> {
  try {
    await requireAuth();

    const flags = await db.featureFlag.findMany({
      include: {
        branchOverrides: {
          where: { branchId },
          include: {
            branch: {
              select: {
                id: true,
                name: true,
              },
            },
          },
        },
      },
      orderBy: [
        { category: "asc" },
        { name: "asc" },
      ],
    });

    return { success: true, data: flags };
  } catch (error) {
    console.error("[FeatureFlags] Error fetching branch feature flags:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to fetch branch feature flags",
    };
  }
}

/**
 * Initialize all feature flags (run once on setup)
 */
export async function initializeFeatureFlagsAction(): Promise<ActionResult<{ count: number }>> {
  try {
    await requireSuperAdmin();

    await initializeFeatureFlags();

    const count = await db.featureFlag.count();

    revalidatePath("/dashboard/settings");

    return {
      success: true,
      data: { count },
    };
  } catch (error) {
    console.error("[FeatureFlags] Error initializing feature flags:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to initialize feature flags",
    };
  }
}

/**
 * Bulk update feature flags
 */
export async function bulkUpdateFeatureFlags(
  updates: { key: FeatureFlagKey; isEnabled: boolean }[]
): Promise<ActionResult<{ updated: number }>> {
  try {
    await requireSuperAdmin();

    let updated = 0;

    for (const update of updates) {
      await db.featureFlag.upsert({
        where: { key: update.key },
        update: { isEnabled: update.isEnabled },
        create: {
          key: update.key,
          name: FEATURE_FLAG_DEFINITIONS[update.key].name,
          description: FEATURE_FLAG_DEFINITIONS[update.key].description,
          isEnabled: update.isEnabled,
          isSystem: FEATURE_FLAG_DEFINITIONS[update.key].isSystem,
          category: FEATURE_FLAG_DEFINITIONS[update.key].category,
        },
      });
      clearFeatureFlagCache(update.key);
      updated++;
    }

    revalidatePath("/dashboard/settings");

    return {
      success: true,
      data: { updated },
    };
  } catch (error) {
    console.error("[FeatureFlags] Error bulk updating feature flags:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to bulk update feature flags",
    };
  }
}
