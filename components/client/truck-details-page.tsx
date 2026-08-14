"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Truck, User, Building2, Clock, DollarSign, CreditCard, FileText } from "lucide-react";
import { CURRENCY_SYMBOL } from "@/lib/constants";
import { StatusBadge, getStatusVariant } from "./data-table";
import { format } from "date-fns";

interface TruckDetailsPageProps {
  entry: {
    id: string;
    ticketId: string;
    plateNumber: string;
    driverName: string;
    driverPhone: string;
    company: string | null;
    entryTime: string | Date;
    expectedExit: string | Date;
    exitTime: string | Date | null;
    parkingSpot: string | null;
    totalCharge: number;
    paidAmount: number;
    status: string;
    notes: string | null;
    branch: {
      id: string;
      name: string;
      location: string;
    };
  };
}

export function TruckDetailsPage({ entry }: TruckDetailsPageProps) {
  const router = useRouter();
  const balanceDue = entry.totalCharge - entry.paidAmount;
  const isPaid = balanceDue <= 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link href="/dashboard/trucks">
            <Button variant="ghost" size="sm">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Trucks
            </Button>
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Truck Entry Details</h1>
            <p className="text-sm text-slate-500">Ticket #{entry.ticketId}</p>
          </div>
        </div>
        <StatusBadge status={entry.status} variant={getStatusVariant(entry.status)} />
      </div>

      {/* Main Content Grid */}
      <div className="grid gap-6 md:grid-cols-2">
        {/* Truck Information */}
        <div className="rounded-lg border border-slate-200 bg-white p-6 space-y-4">
          <h2 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
            <Truck className="h-5 w-5" />
            Truck Information
          </h2>
          <div className="space-y-3">
            <div className="flex justify-between">
              <span className="text-sm text-slate-600">Plate Number:</span>
              <span className="font-semibold">{entry.plateNumber}</span>
            </div>
            {entry.company && (
              <div className="flex justify-between">
                <span className="text-sm text-slate-600">Company:</span>
                <span className="font-semibold">{entry.company}</span>
              </div>
            )}
            {entry.parkingSpot && (
              <div className="flex justify-between">
                <span className="text-sm text-slate-600">Parking Spot:</span>
                <span className="font-semibold">{entry.parkingSpot}</span>
              </div>
            )}
          </div>
        </div>

        {/* Driver Information */}
        <div className="rounded-lg border border-slate-200 bg-white p-6 space-y-4">
          <h2 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
            <User className="h-5 w-5" />
            Driver Information
          </h2>
          <div className="space-y-3">
            <div className="flex justify-between">
              <span className="text-sm text-slate-600">Name:</span>
              <span className="font-semibold">{entry.driverName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-slate-600">Phone:</span>
              <span className="font-semibold">{entry.driverPhone}</span>
            </div>
          </div>
        </div>

        {/* Branch Information */}
        <div className="rounded-lg border border-slate-200 bg-white p-6 space-y-4">
          <h2 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
            <Building2 className="h-5 w-5" />
            Branch Information
          </h2>
          <div className="space-y-3">
            <div className="flex justify-between">
              <span className="text-sm text-slate-600">Branch:</span>
              <span className="font-semibold">{entry.branch.name}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-slate-600">Location:</span>
              <span className="font-semibold">{entry.branch.location}</span>
            </div>
          </div>
        </div>

        {/* Time Information */}
        <div className="rounded-lg border border-slate-200 bg-white p-6 space-y-4">
          <h2 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
            <Clock className="h-5 w-5" />
            Time Information
          </h2>
          <div className="space-y-3">
            <div className="flex justify-between">
              <span className="text-sm text-slate-600">Entry Time:</span>
              <span className="font-semibold">
                {format(new Date(entry.entryTime), "MMM dd, yyyy HH:mm")}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-slate-600">Expected Exit:</span>
              <span className="font-semibold">
                {format(new Date(entry.expectedExit), "MMM dd, yyyy HH:mm")}
              </span>
            </div>
            {entry.exitTime && (
              <div className="flex justify-between">
                <span className="text-sm text-slate-600">Actual Exit:</span>
                <span className="font-semibold">
                  {format(new Date(entry.exitTime), "MMM dd, yyyy HH:mm")}
                </span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Payment Information */}
      <div className="rounded-lg border border-slate-200 bg-white p-6 space-y-4">
        <h2 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
          <DollarSign className="h-5 w-5" />
          Payment Information
        </h2>
        <div className="grid gap-4 md:grid-cols-3">
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
            <p className="text-sm text-slate-600 mb-1">Total Charge</p>
            <p className="text-2xl font-bold text-slate-900">
              {CURRENCY_SYMBOL}{entry.totalCharge.toFixed(2)}
            </p>
          </div>
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
            <p className="text-sm text-slate-600 mb-1">Paid Amount</p>
            <p className="text-2xl font-bold text-green-600">
              {CURRENCY_SYMBOL}{entry.paidAmount.toFixed(2)}
            </p>
          </div>
          <div className={`rounded-lg border p-4 ${
            isPaid 
              ? "border-green-200 bg-green-50" 
              : "border-orange-200 bg-orange-50"
          }`}>
            <p className="text-sm text-slate-600 mb-1">Balance Due</p>
            <p className={`text-2xl font-bold ${
              isPaid ? "text-green-600" : "text-orange-600"
            }`}>
              {CURRENCY_SYMBOL}{balanceDue.toFixed(2)}
            </p>
          </div>
        </div>
      </div>

      {/* Notes */}
      {entry.notes && (
        <div className="rounded-lg border border-slate-200 bg-white p-6 space-y-4">
          <h2 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Notes
          </h2>
          <p className="text-sm text-slate-600">{entry.notes}</p>
        </div>
      )}

      {/* Actions */}
      {entry.status !== "EXITED" && (
        <div className="flex gap-3">
          {balanceDue > 0 && (
            <Button
              onClick={() => router.push(`/dashboard/trucks?payment=${entry.id}`)}
              className="bg-blue-600 hover:bg-blue-700"
            >
              <CreditCard className="h-4 w-4 mr-2" />
              Collect Payment
            </Button>
          )}
          <Link href={`/dashboard/trucks/${entry.id}/exit`}>
            <Button variant="outline">
              Exit Truck
            </Button>
          </Link>
        </div>
      )}
    </div>
  );
}
