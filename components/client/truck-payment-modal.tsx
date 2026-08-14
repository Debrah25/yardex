"use client";

/**
 * Truck Payment Modal Component
 * Handles Paystack payment collection for truck entries
 */

import * as React from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Loader2, CreditCard, CheckCircle2, XCircle, AlertCircle } from "lucide-react";
import { CURRENCY_SYMBOL } from "@/lib/constants";
import { initiatePaystackPayment } from "@/lib/actions/paystack";
import { toast } from "sonner";

interface TruckPaymentModalProps {
  open: boolean;
  onClose: () => void;
  truckEntry: {
    id: string;
    ticketId: string;
    plateNumber: string;
    driverPhone: string;
    totalCharge: number;
    paidAmount: number;
  };
  branchId: string;
}

export function TruckPaymentModal({
  open,
  onClose,
  truckEntry,
  branchId,
}: TruckPaymentModalProps) {
  const [isProcessing, setIsProcessing] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const balanceDue = truckEntry.totalCharge - truckEntry.paidAmount;

  const handlePaystackPayment = async () => {
    setIsProcessing(true);
    setError(null);

    try {
      const callbackUrl = `${window.location.origin}/dashboard/payments/callback`;
      
      const result = await initiatePaystackPayment({
        branchId,
        amount: balanceDue,
        email: `${truckEntry.driverPhone}@cannaland.com`,
        phone: truckEntry.driverPhone,
        truckEntryId: truckEntry.id,
        callbackUrl,
      });

      if (result.success && result.data?.authorizationUrl) {
        // Redirect to Paystack checkout
        window.location.href = result.data.authorizationUrl;
      } else {
        setError(result.error || "Failed to initiate payment");
        toast.error(result.error || "Failed to initiate payment");
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "Payment failed";
      setError(errorMessage);
      toast.error(errorMessage);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Collect Payment</DialogTitle>
          <DialogDescription>
            Process payment for Ticket #{truckEntry.ticketId.slice(0, 12)}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Truck Details */}
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-slate-600">Plate Number:</span>
              <span className="font-semibold">{truckEntry.plateNumber}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-slate-600">Total Charge:</span>
              <span className="font-semibold">
                {CURRENCY_SYMBOL}{truckEntry.totalCharge.toFixed(2)}
              </span>
            </div>
            {truckEntry.paidAmount > 0 && (
              <div className="flex justify-between text-sm">
                <span className="text-slate-600">Paid Amount:</span>
                <span className="font-semibold text-green-600">
                  {CURRENCY_SYMBOL}{truckEntry.paidAmount.toFixed(2)}
                </span>
              </div>
            )}
            <div className="flex justify-between border-t border-slate-300 pt-2">
              <span className="font-semibold text-slate-900">Balance Due:</span>
              <span className="text-lg font-bold text-blue-600">
                {CURRENCY_SYMBOL}{balanceDue.toFixed(2)}
              </span>
            </div>
          </div>

          {/* Payment Method Info */}
          <div className="rounded-lg border border-blue-200 bg-blue-50 p-4">
            <div className="flex items-start gap-3">
              <AlertCircle className="h-5 w-5 text-blue-600 mt-0.5" />
              <div>
                <h4 className="font-medium text-blue-900">Paystack Payment</h4>
                <p className="text-sm text-blue-700 mt-1">
                  Driver will be redirected to secure Paystack checkout to complete payment via Mobile Money or Card.
                </p>
              </div>
            </div>
          </div>

          {/* Error Display */}
          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 p-4">
              <div className="flex items-start gap-3">
                <XCircle className="h-5 w-5 text-red-600 mt-0.5" />
                <div>
                  <h4 className="font-medium text-red-900">Payment Failed</h4>
                  <p className="text-sm text-red-700 mt-1">{error}</p>
                </div>
              </div>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex gap-3">
            <Button
              variant="outline"
              onClick={onClose}
              disabled={isProcessing}
              className="flex-1"
            >
              Cancel
            </Button>
            <Button
              onClick={handlePaystackPayment}
              disabled={isProcessing || balanceDue <= 0}
              className="flex-1 bg-blue-600 hover:bg-blue-700"
            >
              {isProcessing ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Processing...
                </>
              ) : (
                <>
                  <CreditCard className="mr-2 h-4 w-4" />
                  Pay {CURRENCY_SYMBOL}{balanceDue.toFixed(2)}
                </>
              )}
            </Button>
          </div>

          {/* Payment Status Info */}
          {balanceDue <= 0 && (
            <div className="rounded-lg border border-green-200 bg-green-50 p-4">
              <div className="flex items-center gap-3">
                <CheckCircle2 className="h-5 w-5 text-green-600" />
                <div>
                  <h4 className="font-medium text-green-900">Fully Paid</h4>
                  <p className="text-sm text-green-700">
                    This truck entry has been fully paid.
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
