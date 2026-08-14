/**
 * Feature Flags Service
 * Manages feature flag state with caching for performance
 */

import { db } from "@/lib/db";
import { FEATURE_FLAGS, FEATURE_FLAG_DEFINITIONS, type FeatureFlagKey } from "@/lib/feature-flags";

// In-memory cache for feature flags (1 minute TTL)
const cache = new Map<string, { value: boolean; timestamp: number }>();
const CACHE_TTL = 60 * 1000; // 1 minute

/**
 * Check if a feature is enabled globally
 */
export async function isFeatureEnabled(featureKey: FeatureFlagKey): Promise<boolean> {
  const cacheKey = `global:${featureKey}`;
  const cached = cache.get(cacheKey);
  
  if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
    return cached.value;
  }

  try {
    const flag = await db.featureFlag.findUnique({
      where: { key: featureKey },
      select: { isEnabled: true },
    });

    const isEnabled = flag?.isEnabled ?? FEATURE_FLAG_DEFINITIONS[featureKey]?.defaultEnabled ?? false;
    
    cache.set(cacheKey, { value: isEnabled, timestamp: Date.now() });
    return isEnabled;
  } catch (error) {
    console.error(`[FeatureFlags] Error checking feature ${featureKey}:`, error);
    return FEATURE_FLAG_DEFINITIONS[featureKey]?.defaultEnabled ?? false;
  }
}

/**
 * Check if a feature is enabled for a specific branch
 */
export async function isFeatureEnabledForBranch(
  featureKey: FeatureFlagKey,
  branchId: string
): Promise<boolean> {
  const cacheKey = `branch:${branchId}:${featureKey}`;
  const cached = cache.get(cacheKey);
  
  if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
    return cached.value;
  }

  try {
    const flag = await db.featureFlag.findUnique({
      where: { key: featureKey },
      include: {
        branchOverrides: {
          where: { branchId },
          select: { isEnabled: true },
        },
      },
    });

    if (!flag) {
      const defaultValue = FEATURE_FLAG_DEFINITIONS[featureKey]?.defaultEnabled ?? false;
      cache.set(cacheKey, { value: defaultValue, timestamp: Date.now() });
      return defaultValue;
    }

    // Branch override takes precedence
    const isEnabled = flag.branchOverrides[0]?.isEnabled ?? flag.isEnabled;
    
    cache.set(cacheKey, { value: isEnabled, timestamp: Date.now() });
    return isEnabled;
  } catch (error) {
    console.error(`[FeatureFlags] Error checking feature ${featureKey} for branch ${branchId}:`, error);
    return FEATURE_FLAG_DEFINITIONS[featureKey]?.defaultEnabled ?? false;
  }
}

/**
 * Check multiple features at once
 */
export async function areAllFeaturesEnabled(
  featureKeys: FeatureFlagKey[],
  branchId?: string
): Promise<boolean> {
  const checks = await Promise.all(
    featureKeys.map(key => 
      branchId 
        ? isFeatureEnabledForBranch(key, branchId)
        : isFeatureEnabled(key)
    )
  );
  
  return checks.every(enabled => enabled);
}

/**
 * Check if any of the features are enabled
 */
export async function isAnyFeatureEnabled(
  featureKeys: FeatureFlagKey[],
  branchId?: string
): Promise<boolean> {
  const checks = await Promise.all(
    featureKeys.map(key => 
      branchId 
        ? isFeatureEnabledForBranch(key, branchId)
        : isFeatureEnabled(key)
    )
  );
  
  return checks.some(enabled => enabled);
}

/**
 * Get all enabled features for a branch
 */
export async function getEnabledFeatures(branchId?: string): Promise<FeatureFlagKey[]> {
  const enabledFeatures: FeatureFlagKey[] = [];
  
  for (const key of Object.keys(FEATURE_FLAGS) as FeatureFlagKey[]) {
    const isEnabled = branchId 
      ? await isFeatureEnabledForBranch(key, branchId)
      : await isFeatureEnabled(key);
    
    if (isEnabled) {
      enabledFeatures.push(key);
    }
  }
  
  return enabledFeatures;
}

/**
 * Clear cache for a specific feature or all features
 */
export function clearFeatureFlagCache(featureKey?: FeatureFlagKey, branchId?: string): void {
  if (featureKey && branchId) {
    cache.delete(`branch:${branchId}:${featureKey}`);
  } else if (featureKey) {
    cache.delete(`global:${featureKey}`);
    // Clear all branch caches for this feature
    for (const key of cache.keys()) {
      if (key.includes(`:${featureKey}`)) {
        cache.delete(key);
      }
    }
  } else {
    cache.clear();
  }
}

/**
 * Initialize feature flags in database if they don't exist
 */
export async function initializeFeatureFlags(): Promise<void> {
  try {
    for (const [key, definition] of Object.entries(FEATURE_FLAG_DEFINITIONS)) {
      const existing = await db.featureFlag.findUnique({
        where: { key: key as FeatureFlagKey },
      });

      if (!existing) {
        await db.featureFlag.create({
          data: {
            key: key as FeatureFlagKey,
            name: definition.name,
            description: definition.description,
            isEnabled: definition.defaultEnabled,
            isSystem: definition.isSystem,
            category: definition.category,
          },
        });
        console.log(`[FeatureFlags] Initialized feature flag: ${key}`);
      }
    }
  } catch (error) {
    console.error("[FeatureFlags] Error initializing feature flags:", error);
  }
}

/**
 * Require feature to be enabled (throws error if not)
 */
export async function requireFeature(
  featureKey: FeatureFlagKey,
  branchId?: string
): Promise<void> {
  const isEnabled = branchId
    ? await isFeatureEnabledForBranch(featureKey, branchId)
    : await isFeatureEnabled(featureKey);

  if (!isEnabled) {
    const featureName = FEATURE_FLAG_DEFINITIONS[featureKey]?.name || featureKey;
    throw new Error(`Feature "${featureName}" is not enabled`);
  }
}

/**
 * Get feature flag status with metadata
 */
export async function getFeatureFlagStatus(
  featureKey: FeatureFlagKey,
  branchId?: string
): Promise<{
  key: FeatureFlagKey;
  name: string;
  description: string;
  category: string;
  isEnabled: boolean;
  isSystem: boolean;
}> {
  const definition = FEATURE_FLAG_DEFINITIONS[featureKey];
  const isEnabled = branchId
    ? await isFeatureEnabledForBranch(featureKey, branchId)
    : await isFeatureEnabled(featureKey);

  return {
    key: featureKey,
    name: definition.name,
    description: definition.description,
    category: definition.category,
    isEnabled,
    isSystem: definition.isSystem,
  };
}
