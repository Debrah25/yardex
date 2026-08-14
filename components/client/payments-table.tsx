"use client";

import { DataTable, StatusBadge, getStatusVariant } from "./data-table";
import { CURRENCY_SYMBOL, PAYMENT_METHOD_LABELS } from "@/lib/constants";

interface Payment {
  id: string;
  reference: string;
  amount: number;
  method: string;
  branch: {
    id: string;
    name: string;
  };
  booking?: {
    reference?: string;
  } | null;
  truckEntry?: {
    ticketId?: string;
  } | null;
  paidAt: string | Date | null;
  status: string;
}

interface PaymentsTableProps {
  payments: Payment[];
  pagination?: {
    page: number;
    totalPages: number;
    total: number;
    hasMore: boolean;
  };
}

export function PaymentsTable({ payments, pagination }: PaymentsTableProps) {
  const columns = [
    {
      key: "reference",
      header: "Reference",
      cell: (row: Payment) => (
        <span className="font-mono text-sm">{row.reference.slice(0, 12)}</span>
      ),
    },
    {
      key: "amount",
      header: "Amount",
      cell: (row: Payment) => (
        <span className="font-medium">{CURRENCY_SYMBOL}{row.amount.toFixed(2)}</span>
      ),
    },
    {
      key: "method",
      header: "Method",
      cell: (row: Payment) => (
        <span className="text-sm">
          {PAYMENT_METHOD_LABELS[row.method as keyof typeof PAYMENT_METHOD_LABELS]}
        </span>
      ),
    },
    {
      key: "branch",
      header: "Branch",
      cell: (row: Payment) => row.branch.name,
    },
    {
      key: "booking",
      header: "Booking/Ticket",
      cell: (row: Payment) => (
        <span className="font-mono text-xs">
          {row.booking?.reference?.slice(0, 8) || row.truckEntry?.ticketId?.slice(0, 8) || "-"}
        </span>
      ),
    },
    {
      key: "paidAt",
      header: "Date",
      cell: (row: Payment) => 
        row.paidAt ? new Date(row.paidAt).toLocaleString() : "-",
    },
    {
      key: "status",
      header: "Status",
      cell: (row: Payment) => (
        <StatusBadge status={row.status} variant={getStatusVariant(row.status)} />
      ),
    },
  ];

  return (
    <DataTable
      columns={columns}
      data={payments}
      pagination={pagination}
      searchPlaceholder="Search by reference..."
      emptyMessage="No payments found"
    />
  );
}
