"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { TruckEntryForm } from "./truck-entry-form";
import { createTruckEntry } from "@/lib/actions/trucks";
import { Truck, MapPin, ArrowLeft, Building2 } from "lucide-react";
import { CURRENCY_SYMBOL } from "@/lib/constants";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface Branch {
  id: string;
  name: string;
  location: string;
  parkingRate: number;
  parkingRateType: string;
  lodgingRate: number;
}

interface NewTruckEntryClientProps {
  branches: Branch[];
}

export function NewTruckEntryClient({ branches }: NewTruckEntryClientProps) {
  const router = useRouter();
  const [selectedBranchId, setSelectedBranchId] = React.useState<string>("");
  const selectedBranch = branches.find((b) => b.id === selectedBranchId);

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

      {/* Branch Selector */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-center gap-2 mb-4">
          <Building2 className="h-5 w-5 text-slate-600" />
          <h3 className="font-semibold text-slate-900">Select Branch</h3>
        </div>
        <Select value={selectedBranchId} onValueChange={setSelectedBranchId}>
          <SelectTrigger className="w-full">
            <SelectValue placeholder="Choose a branch to record entry" />
          </SelectTrigger>
          <SelectContent>
            {branches.map((branch) => (
              <SelectItem key={branch.id} value={branch.id}>
                <div className="flex items-center gap-2">
                  <span className="font-medium">{branch.name}</span>
                  <span className="text-xs text-slate-500">• {branch.location}</span>
                </div>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Show form only when branch is selected */}
      {selectedBranch ? (
        <>
          {/* Branch Info Card */}
          <div className="rounded-xl border border-blue-200 bg-linear-to-r from-blue-50 to-blue-100 p-4 shadow-sm">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-600 shadow-lg">
                <Truck className="h-6 w-6 text-white" />
              </div>
              <div className="flex-1">
                <h3 className="font-semibold text-blue-900">{selectedBranch.name}</h3>
                <div className="flex items-center gap-1 text-sm text-blue-700">
                  <MapPin className="h-3.5 w-3.5" />
                  {selectedBranch.location}
                </div>
              </div>
              <div className="text-right">
                <p className="text-xs text-blue-600 uppercase tracking-wide">Rate</p>
                <p className="text-lg font-bold text-blue-900">
                  {CURRENCY_SYMBOL}{selectedBranch.parkingRate}/{selectedBranch.parkingRateType === "PER_DAY" ? "day" : "hr"}
                </p>
              </div>
            </div>
          </div>

          {/* Form Card */}
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <TruckEntryForm
              branchId={selectedBranchId}
              branchName={selectedBranch.name}
              parkingRateType={selectedBranch.parkingRateType}
              onSubmit={handleSubmit}
            />
          </div>
        </>
      ) : (
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-8 text-center">
          <Truck className="mx-auto h-12 w-12 text-slate-400" />
          <p className="mt-4 text-slate-600">Select a branch to continue with truck entry</p>
        </div>
      )}
    </div>
  );
}
