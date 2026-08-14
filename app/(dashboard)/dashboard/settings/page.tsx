import { getBranchById, getAllBranchesForSettings } from "@/lib/actions/branches";
import { getSession } from "@/lib/rbac";
import { SettingsPage } from "@/components/client/settings-page";

export const metadata = {
  title: "Settings - Yardex",
};

export default async function SettingsPageRoute() {
  const session = await getSession();
  if (!session) return null;

  const { user } = session;
  let branch = null;
  let branches: any[] = [];

  if (user.branchId) {
    const result = await getBranchById(user.branchId);
    if (result.success && result.data) {
      branch = result.data;
    }
  }

  // For SUPER_ADMIN, fetch all branches with full details
  if (user.role === "SUPER_ADMIN") {
    branches = await getAllBranchesForSettings();
  }

  return <SettingsPage branch={branch} branches={branches} userRole={user.role} />;
}
