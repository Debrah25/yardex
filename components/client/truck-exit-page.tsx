"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ArrowLeft, Truck, AlertCircle, Loader2, CheckCircle2, XCircle } from "lucide-react";
import { CURRENCY_SYMBOL } from "@/lib/constants";
import { processTruckExit } from "@/lib/actions/trucks";
import { toast } from "sonner";
import { format } from "date-fns";

interface TruckExitPageProps {
  entry: {
    id: string;
    ticketId: string;
    plateNumber: string;
    driverName: string;
    totalCharge: number;
    paidAmount: number;
    expectedExit: string | Date;
    branch: {
      name: string;
    };
  };
}

export function TruckExitPage({ entry }: TruckExitPageProps) {
  const router = useRouter();
  const [isProcessing, setIsProcessing] = React.useState(false);
  const [exitNotes, setExitNotes] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);

  const balanceDue = entry.totalCharge - entry.paidAmount;
  const hasUnpaidBalance = balanceDue > 0;

  const handleExit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (hasUnpaidBalance) {
      setError(`Cannot exit truck with unpaid balance of ${CURRENCY_SYMBOL}${balanceDue.toFixed(2)}`);
      toast.error("Payment required before exit");
      return;
    }

    setIsProcessing(true);
    setError(null);

    try {
      const result = await processTruckExit({
        entryId: entry.id,
        exitNotes,
      });

      if (result.success) {
        toast.success("Truck exited successfully");
        router.push("/dashboard/trucks");
      } else {
        setError(result.error || "Failed to process truck exit");
        toast.error(result.error || "Failed to process truck exit");
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "Failed to exit truck";
      setError(errorMessage);
      toast.error(errorMessage);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Link href={`/dashboard/trucks/${entry.id}`}>
          <Button variant="ghost" size="sm">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back
          </Button>
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Exit Truck</h1>
          <p className="text-sm text-slate-500">Process truck exit for Ticket #{entry.ticketId}</p>
        </div>
      </div>

      <form onSubmit={handleExit} className="space-y-6">
        {/* Truck Summary */}
        <div className="rounded-lg border border-slate-200 bg-white p-6 space-y-4">
          <h2 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
            <Truck className="h-5 w-5" />
            Truck Summary
          </h2>
          <div className="space-y-3">
            <div className="flex justify-between">
              <span className="text-sm text-slate-600">Plate Number:</span>
              <span className="font-semibold">{entry.plateNumber}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-slate-600">Driver:</span>
              <span className="font-semibold">{entry.driverName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-slate-600">Branch:</span>
              <span className="font-semibold">{entry.branch.name}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-slate-600">Expected Exit:</span>
              <span className="font-semibold">
                {format(new Date(entry.expectedExit), "MMM dd, yyyy HH:mm")}
              </span>
            </div>
          </div>
        </div>

        {/* Payment Status */}
        <div className={`rounded-lg border p-6 ${
          hasUnpaidBalance 
            ? "border-red-200 bg-red-50" 
            : "border-green-200 bg-green-50"
        }`}>
          <div className="flex items-start gap-3">
            {hasUnpaidBalance ? (
              <XCircle className="h-5 w-5 text-red-600 mt-0.5" />
            ) : (
              <CheckCircle2 className="h-5 w-5 text-green-600 mt-0.5" />
            )}
            <div className="flex-1">
              <h3 className={`font-semibold ${
                hasUnpaidBalance ? "text-red-900" : "text-green-900"
              }`}>
                {hasUnpaidBalance ? "Payment Required" : "Payment Complete"}
              </h3>
              <div className="mt-2 space-y-1">
                <div className="flex justify-between text-sm">
                  <span className={hasUnpaidBalance ? "text-red-700" : "text-green-700"}>
                    Total Charge:
                  </span>
                  <span className="font-semibold">
                    {CURRENCY_SYMBOL}{entry.totalCharge.toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className={hasUnpaidBalance ? "text-red-700" : "text-green-700"}>
                    Paid Amount:
                  </span>
                  <span className="font-semibold">
                    {CURRENCY_SYMBOL}{entry.paidAmount.toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between border-t border-current pt-1">
                  <span className={`font-semibold ${
                    hasUnpaidBalance ? "text-red-900" : "text-green-900"
                  }`}>
                    Balance Due:
                  </span>
                  <span className={`text-lg font-bold ${
                    hasUnpaidBalance ? "text-red-900" : "text-green-900"
                  }`}>
                    {CURRENCY_SYMBOL}{balanceDue.toFixed(2)}
                  </span>
                </div>
              </div>
              {hasUnpaidBalance && (
                <div className="mt-3">
                  <Link href={`/dashboard/trucks?payment=${entry.id}`}>
                    <Button type="button" size="sm" className="bg-red-600 hover:bg-red-700">
                      Collect Payment First
                    </Button>
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Exit Notes */}
        <div className="rounded-lg border border-slate-200 bg-white p-6 space-y-4">
          <Label htmlFor="exitNotes">Exit Notes (Optional)</Label>
          <Textarea
            id="exitNotes"
            placeholder="Add any notes about the truck exit..."
            value={exitNotes}
            onChange={(e) => setExitNotes(e.target.value)}
            rows={4}
          />
        </div>

        {/* Error Display */}
        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 p-4">
            <div className="flex items-start gap-3">
              <AlertCircle className="h-5 w-5 text-red-600 mt-0.5" />
              <div>
                <h4 className="font-medium text-red-900">Exit Failed</h4>
                <p className="text-sm text-red-700 mt-1">{error}</p>
              </div>
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex gap-3">
          <Link href={`/dashboard/trucks/${entry.id}`} className="flex-1">
            <Button type="button" variant="outline" className="w-full">
              Cancel
            </Button>
          </Link>
          <Button
            type="submit"
            disabled={isProcessing || hasUnpaidBalance}
            className="flex-1 bg-blue-600 hover:bg-blue-700"
          >
            {isProcessing ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Processing Exit...
              </>
            ) : (
              "Confirm Exit"
            )}
          </Button>
        </div>

        {/* Warning */}
        {!hasUnpaidBalance && (
          <div className="rounded-lg border border-blue-200 bg-blue-50 p-4">
            <div className="flex items-start gap-3">
              <AlertCircle className="h-5 w-5 text-blue-600 mt-0.5" />
              <div>
                <h4 className="font-medium text-blue-900">Confirm Exit</h4>
                <p className="text-sm text-blue-700 mt-1">
                  Once you confirm, the truck will be marked as exited and can no longer be modified.
                </p>
              </div>
            </div>
          </div>
        )}
      </form>
    </div>
  );
}
