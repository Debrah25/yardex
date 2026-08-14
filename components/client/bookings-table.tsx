"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import { Eye } from "lucide-react";
import { DataTable, StatusBadge, getStatusVariant } from "./data-table";
import { BookingCheckInDialog } from "./booking-check-in-dialog";
import { CURRENCY_SYMBOL } from "@/lib/constants";

interface Booking {
  id: string;
  reference: string;
  plateNumber: string;
  driverName: string;
  driverPhone: string;
  branchId: string;
  branch: {
    id: string;
    name: string;
  };
  serviceType: string;
  checkInDate: string | Date;
  checkOutDate: string | Date;
  estimatedCost: number;
  status: string;
  roomId?: string | null;
}

interface BookingsTableProps {
  bookings: Booking[];
  pagination?: {
    page: number;
    totalPages: number;
    total: number;
    hasMore: boolean;
  };
}

export function BookingsTable({ bookings, pagination }: BookingsTableProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const handleSearch = (query: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (query) {
      params.set("search", query);
      params.set("page", "1");
    } else {
      params.delete("search");
    }
    router.push(`/dashboard/bookings?${params.toString()}`);
  };

  const handlePageChange = (page: number) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("page", page.toString());
    router.push(`/dashboard/bookings?${params.toString()}`);
  };

  const columns = [
    {
      key: "reference",
      header: "Reference",
      cell: (row: Booking) => (
        <span className="font-mono text-sm">{row.reference.slice(0, 12)}</span>
      ),
    },
    {
      key: "plateNumber",
      header: "Plate",
      cell: (row: Booking) => (
        <span className="font-medium">{row.plateNumber}</span>
      ),
    },
    {
      key: "driverName",
      header: "Driver",
      cell: (row: Booking) => (
        <div>
          <div className="font-medium">{row.driverName}</div>
          <div className="text-xs text-gray-500">{row.driverPhone}</div>
        </div>
      ),
    },
    {
      key: "branch",
      header: "Branch",
      cell: (row: Booking) => row.branch.name,
    },
    {
      key: "serviceType",
      header: "Service",
      cell: (row: Booking) => (
        <span className="text-sm">{row.serviceType}</span>
      ),
    },
    {
      key: "checkInDate",
      header: "Check-in",
      cell: (row: Booking) => format(new Date(row.checkInDate), "dd/MM/yyyy"),
    },
    {
      key: "estimatedCost",
      header: "Amount",
      cell: (row: Booking) => (
        <span>{CURRENCY_SYMBOL}{row.estimatedCost.toFixed(2)}</span>
      ),
    },
    {
      key: "status",
      header: "Status",
      cell: (row: Booking) => (
        <StatusBadge status={row.status} variant={getStatusVariant(row.status)} />
      ),
    },
    {
      key: "actions",
      header: "",
      cell: (row: Booking) => (
        <div className="flex items-center gap-2">
          {(row.status === "PENDING" || row.status === "CONFIRMED") && (
            <BookingCheckInDialog
              bookingId={row.id}
              bookingReference={row.reference}
              plateNumber={row.plateNumber}
              status={row.status}
              serviceType={row.serviceType}
              branchId={row.branchId}
              checkInDate={new Date(row.checkInDate)}
              checkOutDate={new Date(row.checkOutDate)}
              existingRoomId={row.roomId}
            />
          )}
          <Link href={`/dashboard/bookings/${row.id}`}>
            <Button variant="ghost" size="sm">
              <Eye className="h-4 w-4" />
            </Button>
          </Link>
        </div>
      ),
    },
  ];

  return (
    <DataTable
      columns={columns}
      data={bookings}
      pagination={pagination}
      onSearch={handleSearch}
      onPageChange={handlePageChange}
      searchPlaceholder="Search by plate, phone, or reference..."
      emptyMessage="No bookings found"
    />
  );
}
