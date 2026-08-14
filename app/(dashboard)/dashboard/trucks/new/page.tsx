import { getSession } from "@/lib/rbac";
import { getBranchById, getActiveBranches } from "@/lib/actions/branches";
import { createTruckEntry } from "@/lib/actions/trucks";
import { TruckEntryForm } from "@/components/client/truck-entry-form";
import { AlertTriangle, Truck, MapPin, ArrowLeft } from "lucide-react";
import Link from "next/link";
import { CURRENCY_SYMBOL } from "@/lib/constants";
import { NewTruckEntryClient } from "@/components/client/new-truck-entry-client";

export const metadata = {
  title: "New Truck Entry - Yardex",
};

export default async function NewTruckEntryPage() {
  const session = await getSession();
  if (!session) return null;

  const { user } = session;

  // Non-admins without branch can't create entries
  if (!user.branchId && user.role !== "SUPER_ADMIN") {
    return (
      <div className="mx-auto max-w-md">
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-8 text-center shadow-sm">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-amber-100">
            <AlertTriangle className="h-8 w-8 text-amber-600" />
          </div>
          <h2 className="mt-4 text-xl font-semibold text-amber-900">No Branch Assigned</h2>
          <p className="mt-2 text-amber-700">
            You need to be assigned to a branch to record truck entries.
          </p>
          <Link
            href="/dashboard"
            className="mt-6 inline-flex items-center gap-2 text-sm font-medium text-amber-700 hover:text-amber-800"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  // SUPER_ADMIN without branch - show branch selector
  if (user.role === "SUPER_ADMIN" && !user.branchId) {
    const branches = await getActiveBranches();
    return <NewTruckEntryClient branches={branches} />;
  }

  // User with assigned branch
  const branchId = user.branchId!;
  const branchResult = await getBranchById(branchId);
  
  if (!branchResult.success || !branchResult.data) {
    return (
      <div className="mx-auto max-w-md">
        <div className="rounded-xl border border-red-200 bg-red-50 p-8 text-center shadow-sm">
          <AlertTriangle className="mx-auto h-8 w-8 text-red-600" />
          <h2 className="mt-4 text-xl font-semibold text-red-900">Branch Not Found</h2>
          <p className="mt-2 text-red-700">Your assigned branch could not be loaded.</p>
          <Link href="/dashboard/trucks" className="mt-4 inline-block text-sm text-red-700 hover:underline">
            Back to Trucks
          </Link>
        </div>
      </div>
    );
  }

  const branch = branchResult.data;

  async function handleSubmit(data: {
    plateNumber: string;
    driverName: string;
    driverPhone: string;
    company?: string;
    purpose?: string;
    parkingSpot?: string;
    durationHours: number;
    branchId: string;
    expectedExit: Date;
  }) {
    "use server";
    
    const result = await createTruckEntry({
      branchId: data.branchId,
      plateNumber: data.plateNumber,
      driverName: data.driverName,
      driverPhone: data.driverPhone,
      company: data.company,
      purpose: data.purpose,
      parkingSpot: data.parkingSpot,
      expectedExit: data.expectedExit,
    });

    return {
      success: result.success,
      error: result.error,
      ticketId: result.data?.ticketId,
    };
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <Link
            href="/dashboard/trucks"
            className="mb-2 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-700"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Trucks
          </Link>
          <h1 className="text-2xl font-bold text-slate-900">Record Truck Entry</h1>
          <p className="text-slate-500">Register a new truck arrival</p>
        </div>
      </div>

      {/* Branch Info Card */}
      <div className="rounded-xl border border-blue-200 bg-linear-to-r from-blue-50 to-blue-100 p-4 shadow-sm">
        <div className="flex items-center gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-600 shadow-lg">
            <Truck className="h-6 w-6 text-white" />
          </div>
          <div className="flex-1">
            <h3 className="font-semibold text-blue-900">{branch.name}</h3>
            <div className="flex items-center gap-1 text-sm text-blue-700">
              <MapPin className="h-3.5 w-3.5" />
              {branch.location}
            </div>
          </div>
          <div className="text-right">
            <p className="text-xs text-blue-600 uppercase tracking-wide">Rate</p>
            <p className="text-lg font-bold text-blue-900">
              {CURRENCY_SYMBOL}{branch.parkingRate}/{branch.parkingRateType === "PER_DAY" ? "day" : "hr"}
            </p>
          </div>
        </div>
      </div>

      {/* Form Card */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <TruckEntryForm
          branchId={branchId}
          branchName={branch.name}
          parkingRateType={branch.parkingRateType}
          onSubmit={handleSubmit}
        />
      </div>
    </div>
  );
}
