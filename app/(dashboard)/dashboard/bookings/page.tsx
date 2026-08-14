import { getBookings } from "@/lib/actions/bookings";
import { getSession } from "@/lib/rbac";
import { BookingsTable } from "@/components/client/bookings-table";
import { BookingsFilters } from "@/components/client/bookings-filters";
import { BookingsRealtime } from "@/components/client/bookings-realtime";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { Plus } from "lucide-react";
import { isFeatureEnabled } from "@/lib/services/feature-flags";
import { redirect } from "next/navigation";

export const metadata = {
  title: "Bookings - Yardex",
};

interface PageProps {
  searchParams: Promise<{ 
    page?: string; 
    status?: string; 
    search?: string;
    dateFrom?: string;
    dateTo?: string;
  }>;
}

export default async function BookingsPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const session = await getSession();
  if (!session) return null;

  // Check if booking system feature is enabled
  const bookingSystemEnabled = await isFeatureEnabled("BOOKING_SYSTEM");
  if (!bookingSystemEnabled) {
    redirect("/dashboard");
  }

  const page = parseInt(params.page || "1");
  const status = params.status || "PENDING";
  const { data: bookings, pagination } = await getBookings({
    page,
    status,
    search: params.search,
    dateFrom: params.dateFrom ? new Date(params.dateFrom) : undefined,
    dateTo: params.dateTo ? new Date(params.dateTo) : undefined,
  });

  return (
    <div className="space-y-6">
      <BookingsRealtime
        initialCount={pagination?.total || 0}
        status={status}
        search={params.search}
        dateFrom={params.dateFrom}
        dateTo={params.dateTo}
      />
      
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900">Bookings</h1>
          <p className="text-sm sm:text-base text-slate-500">Manage parking and lodging reservations</p>
        </div>
        <Link href="/dashboard/bookings/new">
          <Button className="w-full sm:w-auto">
            <Plus className="mr-2 h-4 w-4" />
            New Booking
          </Button>
        </Link>
      </div>

      <BookingsFilters />

      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <BookingsTable bookings={bookings} pagination={pagination} />
      </div>
    </div>
  );
}
