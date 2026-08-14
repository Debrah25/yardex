import { getTruckEntries, getActiveTrucks } from "@/lib/actions/trucks";
import { getSession } from "@/lib/rbac";
import { TrucksTable } from "@/components/client/trucks-table";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { Plus } from "lucide-react";
import { isFeatureEnabled } from "@/lib/services/feature-flags";
import { redirect } from "next/navigation";

export const metadata = {
  title: "Truck Entries - Yardex",
};

interface PageProps {
  searchParams: Promise<{ page?: string; status?: string; search?: string }>;
}

export default async function TrucksPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const session = await getSession();
  if (!session) return null;

  // Check if truck ticketing feature is enabled
  const truckTicketingEnabled = await isFeatureEnabled("TRUCK_TICKETING");
  if (!truckTicketingEnabled) {
    redirect("/dashboard");
  }

  const page = parseInt(params.page || "1");
  const status = params.status || "ACTIVE"; // Default to ACTIVE
  const { data: entries, pagination } = await getTruckEntries({
    page,
    status,
    search: params.search,
  });

  const activeTrucks = await getActiveTrucks();
  const overstayedCount = activeTrucks.filter((t) => t.status === "OVERSTAYED").length;

  // Load payment method feature flags
  const [cashEnabled, momoEnabled, paystackEnabled] = await Promise.all([
    isFeatureEnabled("CASH_PAYMENTS"),
    isFeatureEnabled("MOBILE_MONEY_PAYMENTS"),
    isFeatureEnabled("PAYSTACK_INTEGRATION"),
  ]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900">Truck Entries</h1>
          <p className="text-sm sm:text-base text-slate-500">
            {activeTrucks.length} active • {overstayedCount > 0 && (
              <span className="text-red-600">{overstayedCount} overstayed</span>
            )}
          </p>
        </div>
        <Link href="/dashboard/trucks/new">
          <Button className="w-full sm:w-auto">
            <Plus className="mr-2 h-4 w-4" />
            New Entry
          </Button>
        </Link>
      </div>

      {/* Active Trucks Quick View */}
      {overstayedCount > 0 && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4">
          <h3 className="font-semibold text-red-800">Overstayed Trucks Require Attention</h3>
          <p className="text-sm text-red-600">
            {overstayedCount} truck(s) have exceeded their expected exit time.
          </p>
        </div>
      )}

      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <TrucksTable 
          entries={entries} 
          pagination={pagination}
          currentStatus={status}
          enabledPaymentMethods={{
            cash: cashEnabled,
            momo: momoEnabled,
            paystack: paystackEnabled,
          }}
        />
      </div>
    </div>
  );
}
