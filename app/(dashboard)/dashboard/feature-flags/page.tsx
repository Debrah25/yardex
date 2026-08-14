import { requireSuperAdmin } from "@/lib/rbac";
import { FeatureFlagsManager } from "@/components/client/feature-flags-manager";

export default async function FeatureFlagsPage() {
  await requireSuperAdmin();

  return (
    <div className="container mx-auto py-6">
      <FeatureFlagsManager />
    </div>
  );
}
