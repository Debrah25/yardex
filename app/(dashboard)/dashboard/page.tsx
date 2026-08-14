import { getSession } from "@/lib/rbac";
import { getSuperAdminDashboard, getBranchDashboard } from "@/lib/actions/dashboard";
import { getAlerts } from "@/lib/actions/alerts";
import { StatsCard, StatsGrid } from "@/components/client/stats-card";
import { AlertsPanel } from "@/components/client/alerts-panel";
import { CURRENCY_SYMBOL } from "@/lib/constants";
import {
  Truck,
  Building2,
  TrendingUp,
  AlertTriangle,
} from "lucide-react";

export const metadata = {
  title: "Dashboard - Yardex",
};

export default async function DashboardPage() {
  const session = await getSession();
  if (!session) return null;

  const { user } = session;

  if (user.role === "SUPER_ADMIN") {
    return <SuperAdminDashboard />;
  }

  return <BranchDashboard branchId={user.branchId} />;
}

async function SuperAdminDashboard() {
  const [data, alerts] = await Promise.all([
    getSuperAdminDashboard(),
    getAlerts(),
  ]);

  return (
    <div className="space-y-8">
      {/* Header with gradient */}
      <div className="rounded-2xl bg-linear-to-r from-indigo-600 via-blue-600 to-indigo-700 p-4 sm:p-6 text-white shadow-xl shadow-blue-500/20">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold">Super Admin Dashboard</h1>
            <p className="mt-1 text-sm sm:text-base text-blue-100">Overview of all branches and operations</p>
          </div>
          <div className="flex items-center gap-2 rounded-lg bg-white/20 backdrop-blur-sm px-3 py-1.5 sm:px-4 sm:py-2 text-xs sm:text-sm font-medium w-fit">
            <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
            Live Data
          </div>
        </div>
      </div>

      <StatsGrid columns={4}>
        <StatsCard
          title="Total Branches"
          value={data.totalBranches}
          description={`${data.activeBranches} active`}
          icon="building"
        />
        <StatsCard
          title="Active Trucks"
          value={data.activeTrucks}
          description="Currently parked"
          icon="truck"
          variant={data.overstayedTrucks > 0 ? "warning" : "default"}
        />
        <StatsCard
          title="Today's Revenue"
          value={`${CURRENCY_SYMBOL}${data.todayRevenue.toLocaleString()}`}
          description="All branches"
          icon="dollar"
          variant="success"
        />
        <StatsCard
          title="Overstayed"
          value={data.overstayedTrucks}
          description="Require attention"
          icon="alert"
          variant={data.overstayedTrucks > 0 ? "danger" : "default"}
        />
      </StatsGrid>

      {/* Alerts Panel */}
      {alerts.length > 0 && (
        <AlertsPanel alerts={alerts} title="Active Alerts" maxItems={5} />
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm hover:shadow-md transition-shadow">
          <h3 className="mb-4 text-lg font-semibold text-slate-900 flex items-center gap-2">
            <div className="h-8 w-1 rounded-full bg-linear-to-b from-emerald-500 to-emerald-600" />
            Revenue Summary
          </h3>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-gray-600">Total Revenue</span>
              <span className="text-xl font-bold">{CURRENCY_SYMBOL}{data.totalRevenue.toLocaleString()}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-gray-600">Pending Payments</span>
              <span className="text-lg font-medium text-orange-600">{CURRENCY_SYMBOL}{data.pendingPayments.toLocaleString()}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-gray-600">This Month Bookings</span>
              <span className="text-lg font-medium">{data.totalBookings}</span>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm hover:shadow-md transition-shadow">
          <h3 className="mb-4 text-lg font-semibold text-slate-900 flex items-center gap-2">
            <div className="h-8 w-1 rounded-full bg-linear-to-b from-blue-500 to-blue-600" />
            Quick Stats
          </h3>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-gray-600">Total Trucks Processed</span>
              <span className="text-lg font-medium">{data.totalTrucks}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-gray-600">Active Branches</span>
              <span className="text-lg font-medium">{data.activeBranches}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Branch Comparison */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm hover:shadow-md transition-shadow">
        <h3 className="mb-4 text-lg font-semibold text-slate-900 flex items-center gap-2">
          <div className="h-8 w-1 rounded-full bg-linear-to-b from-purple-500 to-purple-600" />
          Branch Performance
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-left">
                <th className="pb-3 font-medium">Branch</th>
                <th className="pb-3 font-medium">Active Trucks</th>
                <th className="pb-3 font-medium">Parking Capacity</th>
                <th className="pb-3 font-medium">Today Revenue</th>
                <th className="pb-3 font-medium">Unpaid</th>
                <th className="pb-3 font-medium">Overstayed</th>
              </tr>
            </thead>
            <tbody>
              {data.branchComparison.map((branch) => (
                <tr key={branch.id} className="border-b last:border-0">
                  <td className="py-3 font-medium">{branch.name}</td>
                  <td className="py-3">{branch.stats.activeTrucks}</td>
                  <td className="py-3">
                    {branch.stats.activeTrucks}/{branch.parkingCapacity}
                    <span className="ml-2 text-xs text-gray-500">
                      ({Math.round((branch.stats.activeTrucks / branch.parkingCapacity) * 100)}%)
                    </span>
                  </td>
                  <td className="py-3">{CURRENCY_SYMBOL}{branch.stats.todayRevenue.toLocaleString()}</td>
                  <td className="py-3 text-orange-600">{CURRENCY_SYMBOL}{branch.stats.unpaidBalance.toLocaleString()}</td>
                  <td className="py-3">
                    {branch.stats.overstayedTrucks > 0 ? (
                      <span className="rounded-full bg-red-100 px-2 py-1 text-xs text-red-700">
                        {branch.stats.overstayedTrucks}
                      </span>
                    ) : (
                      <span className="text-green-600">0</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

async function BranchDashboard({ branchId }: { branchId: string | null }) {
  if (!branchId) {
    return (
      <div className="rounded-lg border bg-yellow-50 p-6 text-center">
        <AlertTriangle className="mx-auto h-12 w-12 text-yellow-600" />
        <h2 className="mt-4 text-lg font-semibold">No Branch Assigned</h2>
        <p className="mt-2 text-gray-600">
          Please contact your administrator to be assigned to a branch.
        </p>
      </div>
    );
  }

  const [data, alerts] = await Promise.all([
    getBranchDashboard(branchId),
    getAlerts(),
  ]);
  if (!data) return null;

  return (
    <div className="space-y-8">
      {/* Header with gradient */}
      <div className="rounded-2xl bg-linear-to-r from-emerald-600 via-teal-600 to-emerald-700 p-4 sm:p-6 text-white shadow-xl shadow-emerald-500/20">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold">{data.branchName} Dashboard</h1>
            <p className="mt-1 text-sm sm:text-base text-emerald-100">Branch operations overview</p>
          </div>
          <div className="flex items-center gap-2 rounded-lg bg-white/20 backdrop-blur-sm px-3 py-1.5 sm:px-4 sm:py-2 text-xs sm:text-sm font-medium w-fit">
            <span className="h-2 w-2 rounded-full bg-white animate-pulse" />
            Live Data
          </div>
        </div>
      </div>

      <StatsGrid columns={4}>
        <StatsCard
          title="Active Trucks"
          value={data.activeTrucks}
          description={`${data.parkingOccupancy}% capacity`}
          icon="truck"
        />
        <StatsCard
          title="Today's Revenue"
          value={`${CURRENCY_SYMBOL}${data.todayRevenue.toLocaleString()}`}
          icon="dollar"
          variant="success"
        />
        <StatsCard
          title="Unpaid Balance"
          value={`${CURRENCY_SYMBOL}${data.unpaidBalance.toLocaleString()}`}
          icon="clock"
          variant={data.unpaidBalance > 0 ? "warning" : "default"}
        />
        <StatsCard
          title="Overstayed"
          value={data.overstayedCount}
          icon="alert"
          variant={data.overstayedCount > 0 ? "danger" : "default"}
        />
      </StatsGrid>

      {/* Alerts Panel */}
      {alerts.length > 0 && (
        <AlertsPanel alerts={alerts} title="Active Alerts" maxItems={5} />
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Revenue Summary */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm hover:shadow-md transition-shadow">
          <h3 className="mb-4 flex items-center gap-2 text-lg font-semibold">
            <div className="h-8 w-1 rounded-full bg-linear-to-b from-emerald-500 to-emerald-600" />
            <TrendingUp className="h-5 w-5 text-emerald-600" />
            Revenue Summary
          </h3>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-gray-600">Today</span>
              <span className="font-bold">{CURRENCY_SYMBOL}{data.todayRevenue.toLocaleString()}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-gray-600">This Week</span>
              <span className="font-medium">{CURRENCY_SYMBOL}{data.weekRevenue.toLocaleString()}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-gray-600">This Month</span>
              <span className="font-medium">{CURRENCY_SYMBOL}{data.monthRevenue.toLocaleString()}</span>
            </div>
          </div>
        </div>

        {/* Occupancy */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm hover:shadow-md transition-shadow">
          <h3 className="mb-4 flex items-center gap-2 text-lg font-semibold">
            <div className="h-8 w-1 rounded-full bg-linear-to-b from-blue-500 to-blue-600" />
            <Building2 className="h-5 w-5 text-blue-600" />
            Occupancy
          </h3>
          <div className="space-y-4">
            <div>
              <div className="mb-1 flex justify-between text-sm">
                <span>Parking</span>
                <span>{data.parkingOccupancy}%</span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-gray-200">
                <div
                  className="h-full bg-blue-600"
                  style={{ width: `${data.parkingOccupancy}%` }}
                />
              </div>
            </div>
            <div>
              <div className="mb-1 flex justify-between text-sm">
                <span>Lodging</span>
                <span>{data.lodgingOccupancy}%</span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-gray-200">
                <div
                  className="h-full bg-green-600"
                  style={{ width: `${data.lodgingOccupancy}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Recent Entries */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm hover:shadow-md transition-shadow">
        <h3 className="mb-4 flex items-center gap-2 text-lg font-semibold">
          <div className="h-8 w-1 rounded-full bg-linear-to-b from-purple-500 to-purple-600" />
          <Truck className="h-5 w-5 text-purple-600" />
          Recent Entries
        </h3>
        {data.recentEntries.length === 0 ? (
          <p className="text-center text-gray-500">No recent entries</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left">
                  <th className="pb-3 font-medium">Ticket</th>
                  <th className="pb-3 font-medium">Plate</th>
                  <th className="pb-3 font-medium">Driver</th>
                  <th className="pb-3 font-medium">Entry Time</th>
                  <th className="pb-3 font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {data.recentEntries.slice(0, 5).map((entry) => (
                  <tr key={entry.id} className="border-b last:border-0">
                    <td className="py-3 font-mono text-xs">{entry.ticketId}</td>
                    <td className="py-3 font-medium">{entry.plateNumber}</td>
                    <td className="py-3">{entry.driverName}</td>
                    <td className="py-3">{new Date(entry.entryTime).toLocaleString()}</td>
                    <td className="py-3">
                      <span
                        className={`rounded-full px-2 py-1 text-xs ${
                          entry.status === "ACTIVE"
                            ? "bg-green-100 text-green-700"
                            : entry.status === "OVERSTAYED"
                            ? "bg-red-100 text-red-700"
                            : "bg-gray-100 text-gray-700"
                        }`}
                      >
                        {entry.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
