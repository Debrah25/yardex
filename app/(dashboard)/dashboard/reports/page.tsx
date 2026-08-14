import { getRevenueReport, getOccupancyReport, getActivityReport } from "@/lib/actions/reports";
import { getSession } from "@/lib/rbac";
import { ReportsPage } from "@/components/client/reports-page";
import { isFeatureEnabled } from "@/lib/services/feature-flags";
import { redirect } from "next/navigation";

export const metadata = {
  title: "Reports - Yardex",
};

export default async function ReportsPageRoute() {
  const session = await getSession();
  if (!session) return null;

  // Check if reports module feature is enabled
  const reportsEnabled = await isFeatureEnabled("REPORTS_MODULE");
  if (!reportsEnabled) {
    redirect("/dashboard");
  }

  const [revenue, occupancy, activity] = await Promise.all([
    getRevenueReport(),
    getOccupancyReport(),
    getActivityReport(),
  ]);

  return <ReportsPage revenue={revenue} occupancy={occupancy} activity={activity} />;
}
