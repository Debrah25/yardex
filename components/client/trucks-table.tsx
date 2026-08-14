"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Eye, LogOut, CreditCard } from "lucide-react";
import { DataTable, StatusBadge, getStatusVariant } from "./data-table";
import { CURRENCY_SYMBOL } from "@/lib/constants";
import { TruckPaymentModalFull } from "./truck-payment-modal-full";
import { format } from "date-fns";

interface TruckEntry {
  id: string;
  ticketId: string;
  plateNumber: string;
  driverName: string;
  driverPhone: string;
  company: string | null;
  entryTime: string | Date;
  expectedExit: string | Date;
  totalCharge: number;
  paidAmount: number;
  status: string;
  branchId: string;
}

interface TrucksTableProps {
  entries: TruckEntry[];
  pagination?: {
    page: number;
    totalPages: number;
    total: number;
    hasMore: boolean;
  };
  currentStatus?: string;
  enabledPaymentMethods?: {
    cash: boolean;
    momo: boolean;
    paystack: boolean;
  };
}

export function TrucksTable({ entries, pagination, currentStatus, enabledPaymentMethods }: TrucksTableProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [paymentEntry, setPaymentEntry] = React.useState<TruckEntry | null>(null);

  const handleSearch = (query: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (query) {
      params.set("search", query);
      params.set("page", "1");
    } else {
      params.delete("search");
    }
    router.push(`/dashboard/trucks?${params.toString()}`);
  };

  const handlePageChange = (page: number) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("page", page.toString());
    router.push(`/dashboard/trucks?${params.toString()}`);
  };

  const handleStatusFilter = (status: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (status === "ALL") {
      params.delete("status");
    } else {
      params.set("status", status);
    }
    params.set("page", "1");
    router.push(`/dashboard/trucks?${params.toString()}`);
  };

  const handlePaymentComplete = () => {
    setPaymentEntry(null);
    router.refresh();
  };

  const columns = [
    {
      key: "ticketId",
      header: "Ticket",
      cell: (row: TruckEntry) => (
        <span className="font-mono text-sm">{row.ticketId.slice(0, 12)}</span>
      ),
    },
    {
      key: "plateNumber",
      header: "Plate",
      cell: (row: TruckEntry) => (
        <span className="font-medium">{row.plateNumber}</span>
      ),
    },
    {
      key: "driverName",
      header: "Driver",
    },
    {
      key: "company",
      header: "Company",
      cell: (row: TruckEntry) => row.company || "-",
    },
    {
      key: "entryTime",
      header: "Entry",
      cell: (row: TruckEntry) => format(new Date(row.entryTime), "dd/MM/yyyy, HH:mm"),
    },
    {
      key: "expectedExit",
      header: "Expected Exit",
      cell: (row: TruckEntry) => format(new Date(row.expectedExit), "dd/MM/yyyy, HH:mm"),
    },
    {
      key: "totalCharge",
      header: "Charge",
      cell: (row: TruckEntry) => (
        <span>{CURRENCY_SYMBOL}{row.totalCharge.toFixed(2)}</span>
      ),
    },
    {
      key: "paymentStatus",
      header: "Payment",
      cell: (row: TruckEntry) => {
        const balanceDue = row.totalCharge - row.paidAmount;
        const isPaid = balanceDue <= 0;
        return (
          <span className={`text-xs font-medium px-2 py-1 rounded-full ${
            isPaid 
              ? "bg-green-100 text-green-700" 
              : "bg-orange-100 text-orange-700"
          }`}>
            {isPaid ? "Paid" : `${CURRENCY_SYMBOL}${balanceDue.toFixed(2)} Due`}
          </span>
        );
      },
    },
    {
      key: "status",
      header: "Status",
      cell: (row: TruckEntry) => (
        <StatusBadge status={row.status} variant={getStatusVariant(row.status)} />
      ),
    },
    {
      key: "actions",
      header: "",
      cell: (row: TruckEntry) => {
        const balanceDue = row.totalCharge - row.paidAmount;
        const hasUnpaidBalance = balanceDue > 0;

        return (
          <div className="flex gap-1">
            <Link href={`/dashboard/trucks/${row.id}`}>
              <Button variant="ghost" size="sm">
                <Eye className="h-4 w-4" />
              </Button>
            </Link>
            {row.status !== "EXITED" && hasUnpaidBalance && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setPaymentEntry(row)}
                className="text-blue-600 hover:text-blue-700"
              >
                <CreditCard className="h-4 w-4" />
              </Button>
            )}
            {row.status !== "EXITED" && (
              <Link href={`/dashboard/trucks/${row.id}/exit`}>
                <Button variant="ghost" size="sm">
                  <LogOut className="h-4 w-4" />
                </Button>
              </Link>
            )}
          </div>
        );
      },
    },
  ];

  const statusFilters = [
    { label: "Active", value: "ACTIVE" },
    { label: "Overstayed", value: "OVERSTAYED" },
    { label: "Exited", value: "EXITED" },
    { label: "All", value: "ALL" },
  ];

  return (
    <>
      {/* Status Filters */}
      <div className="mb-4 flex gap-2 flex-wrap">
        {statusFilters.map((filter) => (
          <Button
            key={filter.value}
            variant={currentStatus === filter.value ? "default" : "outline"}
            size="sm"
            onClick={() => handleStatusFilter(filter.value)}
          >
            {filter.label}
          </Button>
        ))}
      </div>

      <DataTable
        columns={columns}
        data={entries}
        pagination={pagination}
        onSearch={handleSearch}
        onPageChange={handlePageChange}
        searchPlaceholder="Search by plate or ticket..."
        emptyMessage="No truck entries found"
      />

      {paymentEntry && (
        <TruckPaymentModalFull
          open={!!paymentEntry}
          onClose={() => setPaymentEntry(null)}
          truckEntry={paymentEntry}
          branchId={paymentEntry.branchId}
          onPaymentComplete={handlePaymentComplete}
          enabledPaymentMethods={enabledPaymentMethods}
        />
      )}
    </>
  );
}
