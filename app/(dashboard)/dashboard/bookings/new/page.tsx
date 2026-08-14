import { getSession } from "@/lib/rbac";
import { getActiveBranches } from "@/lib/actions/branches";
import { createBooking } from "@/lib/actions/bookings";
import { BookingForm } from "@/components/client/booking-form";
import { ArrowLeft, CalendarDays, Building2 } from "lucide-react";
import Link from "next/link";
import { isFeatureEnabled } from "@/lib/services/feature-flags";

export const metadata = {
  title: "New Booking - Yardex",
};

export default async function NewBookingPage() {
  const session = await getSession();
  if (!session) return null;

  const [branches, lodgingEnabled] = await Promise.all([
    getActiveBranches(),
    isFeatureEnabled("LODGING_MANAGEMENT"),
  ]);

  async function handleSubmit(data: {
    branchId: string;
    serviceType: "PARKING" | "LODGING" | "BOTH";
    plateNumber: string;
    driverName: string;
    driverPhone: string;
    company?: string;
    checkInDate: Date;
    checkOutDate: Date;
    roomId?: string;
    notes?: string;
  }) {
    "use server";

    const result = await createBooking({
      branchId: data.branchId,
      serviceType: data.serviceType,
      plateNumber: data.plateNumber,
      driverName: data.driverName,
      driverPhone: data.driverPhone,
      company: data.company,
      checkInDate: data.checkInDate,
      checkOutDate: data.checkOutDate,
      roomId: data.roomId,
      notes: data.notes,
      bookingType: "WALK_IN",
    });

    return {
      success: result.success,
      error: result.error,
      reference: result.data?.reference,
    };
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      {/* Header */}
      <div>
        <Link
          href="/dashboard/bookings"
          className="mb-2 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-700"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Bookings
        </Link>
        <h1 className="text-2xl font-bold text-slate-900">New Booking</h1>
        <p className="text-slate-500">Create a walk-in or advance booking</p>
      </div>

      {/* Info Card */}
      <div className="rounded-xl border border-emerald-200 bg-linear-to-r from-emerald-50 to-teal-50 p-4 shadow-sm">
        <div className="flex items-center gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-600 shadow-lg">
            <CalendarDays className="h-6 w-6 text-white" />
          </div>
          <div>
            <h3 className="font-semibold text-emerald-900">Quick Booking</h3>
            <p className="text-sm text-emerald-700">
              {lodgingEnabled 
                ? "Book parking, lodging, or both services for your drivers"
                : "Book parking for your drivers"}
            </p>
          </div>
        </div>
      </div>

      {/* Available Branches */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex items-center gap-2 text-sm font-medium text-slate-900">
          <Building2 className="h-4 w-4" />
          Available Locations ({branches.length})
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {branches.map((branch) => (
            <span
              key={branch.id}
              className="rounded-full bg-slate-100 px-3 py-1 text-sm text-slate-700"
            >
              {branch.name}
            </span>
          ))}
        </div>
      </div>

      {/* Form Card */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <BookingForm branches={branches} onSubmit={handleSubmit} lodgingEnabled={lodgingEnabled} />
      </div>
    </div>
  );
}
