/**
 * React Hook for Feature Flags
 * Client-side feature flag checking
 */

import { useState, useEffect } from "react";
import type { FeatureFlagKey } from "@/lib/feature-flags";

/**
 * Hook to check if a feature is enabled
 * Note: This makes a server action call, so use sparingly
 */
export function useFeatureFlag(featureKey: FeatureFlagKey, branchId?: string) {
  const [isEnabled, setIsEnabled] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function checkFeature() {
      try {
        // Import dynamically to avoid circular dependencies
        const { isFeatureEnabled, isFeatureEnabledForBranch } = await import(
          "@/lib/services/feature-flags"
        );

        const enabled = branchId
          ? await isFeatureEnabledForBranch(featureKey, branchId)
          : await isFeatureEnabled(featureKey);

        setIsEnabled(enabled);
      } catch (error) {
        console.error(`Error checking feature flag ${featureKey}:`, error);
        setIsEnabled(false);
      } finally {
        setLoading(false);
      }
    }

    checkFeature();
  }, [featureKey, branchId]);

  return { isEnabled, loading };
}

/**
 * Hook to check multiple features at once
 */
export function useFeatureFlags(featureKeys: FeatureFlagKey[], branchId?: string) {
  const [flags, setFlags] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function checkFeatures() {
      try {
        const { isFeatureEnabled, isFeatureEnabledForBranch } = await import(
          "@/lib/services/feature-flags"
        );

        const results: Record<string, boolean> = {};

        for (const key of featureKeys) {
          const enabled = branchId
            ? await isFeatureEnabledForBranch(key, branchId)
            : await isFeatureEnabled(key);
          results[key] = enabled;
        }

        setFlags(results);
      } catch (error) {
        console.error("Error checking feature flags:", error);
        setFlags({});
      } finally {
        setLoading(false);
      }
    }

    checkFeatures();
  }, [featureKeys, branchId]);

  return { flags, loading };
}
