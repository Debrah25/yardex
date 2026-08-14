"use client";

import { ReactNode } from "react";
import { useFeatureFlag } from "@/hooks/use-feature-flag";
import type { FeatureFlagKey } from "@/lib/feature-flags";
import { Loader2 } from "lucide-react";

interface FeatureGateProps {
  feature: FeatureFlagKey;
  branchId?: string;
  fallback?: ReactNode;
  loadingFallback?: ReactNode;
  children: ReactNode;
}

/**
 * Component to conditionally render content based on feature flags
 * 
 * @example
 * ```tsx
 * <FeatureGate feature="LODGING_MANAGEMENT">
 *   <LodgingSection />
 * </FeatureGate>
 * ```
 */
export function FeatureGate({
  feature,
  branchId,
  fallback = null,
  loadingFallback = <Loader2 className="h-4 w-4 animate-spin" />,
  children,
}: FeatureGateProps) {
  const { isEnabled, loading } = useFeatureFlag(feature, branchId);

  if (loading) {
    return <>{loadingFallback}</>;
  }

  if (!isEnabled) {
    return <>{fallback}</>;
  }

  return <>{children}</>;
}

/**
 * Higher-order component to wrap a component with feature flag check
 * 
 * @example
 * ```tsx
 * const LodgingPage = withFeatureGate(
 *   LodgingPageComponent,
 *   "LODGING_MANAGEMENT",
 *   <div>Lodging feature is disabled</div>
 * );
 * ```
 */
export function withFeatureGate<P extends object>(
  Component: React.ComponentType<P>,
  feature: FeatureFlagKey,
  fallback?: ReactNode
) {
  return function FeatureGatedComponent(props: P & { branchId?: string }) {
    const { branchId, ...componentProps } = props;
    return (
      <FeatureGate feature={feature} branchId={branchId} fallback={fallback}>
        <Component {...(componentProps as P)} />
      </FeatureGate>
    );
  };
}
