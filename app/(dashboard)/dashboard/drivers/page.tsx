import { getDrivers, getDriverStats } from "@/lib/actions/drivers";
import { getActiveBranches } from "@/lib/actions/branches";
import { getSession } from "@/lib/rbac";
import { DriversPage } from "@/components/client/drivers-page";
import { isFeatureEnabled } from "@/lib/services/feature-flags";
import { redirect } from "next/navigation";

export const metadata = {
  title: "Drivers - Yardex",
};

interface PageProps {
  searchParams: Promise<{ page?: string; search?: string }>;
}

export default async function DriversPageRoute({ searchParams }: PageProps) {
  const params = await searchParams;
  const session = await getSession();
  if (!session) return null;

  // Check if driver management feature is enabled
  const driverManagementEnabled = await isFeatureEnabled("DRIVER_MANAGEMENT");
  if (!driverManagementEnabled) {
    redirect("/dashboard");
  }

  const page = parseInt(params.page || "1");

  const [{ data: drivers, pagination }, branches, stats] = await Promise.all([
    getDrivers({ page, search: params.search }),
    getActiveBranches(),
    getDriverStats(),
  ]);

  return (
    <DriversPage
      drivers={drivers as any}
      branches={branches}
      stats={stats}
      pagination={pagination}
    />
  );
}
