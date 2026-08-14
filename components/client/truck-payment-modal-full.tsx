"use client";

/**
 * Comprehensive Truck Payment Modal Component
 * Supports Cash, Mobile Money, and Paystack payments based on feature flags
 */

import * as React from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Loader2, CreditCard, Banknote, Smartphone, CheckCircle2, XCircle } from "lucide-react";
import { CURRENCY_SYMBOL } from "@/lib/constants";
import { initiatePaystackPayment } from "@/lib/actions/paystack";
import { recordCashPaymentAction, initiateMoMoPaymentAction } from "@/lib/actions/payments";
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
  onPaymentComplete?: () => void;
  enabledPaymentMethods?: {
    cash: boolean;
    momo: boolean;
    paystack: boolean;
  };
}

export function TruckPaymentModalFull({
  open,
  onClose,
  truckEntry,
  branchId,
  onPaymentComplete,
  enabledPaymentMethods = { cash: false, momo: false, paystack: true },
}: TruckPaymentModalProps) {
  const [paymentMethod, setPaymentMethod] = React.useState<"paystack" | "cash" | "momo">("paystack");
  const [isProcessing, setIsProcessing] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [success, setSuccess] = React.useState<string | null>(null);

  // Feature flags from props
  const cashEnabled = enabledPaymentMethods.cash;
  const momoEnabled = enabledPaymentMethods.momo;
  const paystackEnabled = enabledPaymentMethods.paystack;

  // Cash payment state
  const [cashNotes, setCashNotes] = React.useState("");

  // MoMo payment state
  const [momoPhone, setMomoPhone] = React.useState(truckEntry.driverPhone);

  const balanceDue = truckEntry.totalCharge - truckEntry.paidAmount;

  // Set default payment method based on enabled features
  React.useEffect(() => {
    if (paystackEnabled) {
      setPaymentMethod("paystack");
    } else if (cashEnabled) {
      setPaymentMethod("cash");
    } else if (momoEnabled) {
      setPaymentMethod("momo");
    }
  }, [paystackEnabled, cashEnabled, momoEnabled]);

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

  const handleCashPayment = async () => {
    setIsProcessing(true);
    setError(null);

    try {
      const result = await recordCashPaymentAction({
        branchId,
        amount: balanceDue,
        truckEntryId: truckEntry.id,
        notes: cashNotes,
      });

      if (result.success && result.data) {
        setSuccess(`Cash payment recorded. Receipt: ${result.data.receiptNumber}`);
        toast.success("Cash payment recorded successfully");
        setTimeout(() => {
          onPaymentComplete?.();
          onClose();
        }, 2000);
      } else {
        setError(result.error || "Failed to record cash payment");
        toast.error(result.error || "Failed to record cash payment");
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "Payment failed";
      setError(errorMessage);
      toast.error(errorMessage);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleMoMoPayment = async () => {
    if (!momoPhone || momoPhone.length < 10) {
      setError("Please enter a valid phone number");
      return;
    }

    setIsProcessing(true);
    setError(null);

    try {
      const result = await initiateMoMoPaymentAction({
        branchId,
        amount: balanceDue,
        phone: momoPhone,
        truckEntryId: truckEntry.id,
      });

      if (result.success && result.data) {
        setSuccess(`Mobile Money payment initiated. Reference: ${result.data.reference}`);
        toast.success("Mobile Money payment initiated. Please approve on your phone.");
        setTimeout(() => {
          onPaymentComplete?.();
          onClose();
        }, 2000);
      } else {
        setError(result.error || "Failed to initiate Mobile Money payment");
        toast.error(result.error || "Failed to initiate Mobile Money payment");
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "Payment failed";
      setError(errorMessage);
      toast.error(errorMessage);
    } finally {
      setIsProcessing(false);
    }
  };

  const handlePayment = () => {
    if (paymentMethod === "paystack") {
      handlePaystackPayment();
    } else if (paymentMethod === "cash") {
      handleCashPayment();
    } else if (paymentMethod === "momo") {
      handleMoMoPayment();
    }
  };

  // Count enabled payment methods
  const enabledMethods = [paystackEnabled, cashEnabled, momoEnabled].filter(Boolean).length;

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

          {/* Success Message */}
          {success && (
            <div className="rounded-lg border border-green-200 bg-green-50 p-4">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="h-5 w-5 text-green-600 mt-0.5" />
                <div>
                  <h4 className="font-medium text-green-900">Payment Successful</h4>
                  <p className="text-sm text-green-700 mt-1">{success}</p>
                </div>
              </div>
            </div>
          )}

          {/* Error Message */}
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

          {/* Payment Methods */}
          {!success && enabledMethods > 1 && (
            <Tabs value={paymentMethod} onValueChange={(v) => setPaymentMethod(v as "paystack" | "cash" | "momo")}>
              <TabsList className="grid w-full grid-cols-3">
                {paystackEnabled && (
                  <TabsTrigger value="paystack">
                    <CreditCard className="h-4 w-4 mr-1" />
                    Paystack
                  </TabsTrigger>
                )}
                {cashEnabled && (
                  <TabsTrigger value="cash">
                    <Banknote className="h-4 w-4 mr-1" />
                    Cash
                  </TabsTrigger>
                )}
                {momoEnabled && (
                  <TabsTrigger value="momo">
                    <Smartphone className="h-4 w-4 mr-1" />
                    MoMo
                  </TabsTrigger>
                )}
              </TabsList>

              {paystackEnabled && (
                <TabsContent value="paystack" className="space-y-3">
                  <p className="text-sm text-slate-600">
                    Driver will be redirected to secure Paystack checkout to complete payment via Mobile Money or Card.
                  </p>
                </TabsContent>
              )}

              {cashEnabled && (
                <TabsContent value="cash" className="space-y-3">
                  <div className="space-y-2">
                    <Label htmlFor="cashNotes">Notes (Optional)</Label>
                    <Input
                      id="cashNotes"
                      placeholder="Add payment notes..."
                      value={cashNotes}
                      onChange={(e) => setCashNotes(e.target.value)}
                    />
                  </div>
                  <p className="text-sm text-slate-600">
                    Record cash payment received from driver.
                  </p>
                </TabsContent>
              )}

              {momoEnabled && (
                <TabsContent value="momo" className="space-y-3">
                  <div className="space-y-2">
                    <Label htmlFor="momoPhone">Mobile Money Number</Label>
                    <Input
                      id="momoPhone"
                      placeholder="0241234567"
                      value={momoPhone}
                      onChange={(e) => setMomoPhone(e.target.value)}
                    />
                  </div>
                  <p className="text-sm text-slate-600">
                    Driver will receive a prompt to approve payment on their phone.
                  </p>
                </TabsContent>
              )}
            </Tabs>
          )}

          {/* Single Payment Method (No Tabs) */}
          {!success && enabledMethods === 1 && (
            <div className="space-y-3">
              {paystackEnabled && (
                <p className="text-sm text-slate-600">
                  Driver will be redirected to secure Paystack checkout to complete payment via Mobile Money or Card.
                </p>
              )}
              {cashEnabled && (
                <div className="space-y-2">
                  <Label htmlFor="cashNotes">Notes (Optional)</Label>
                  <Input
                    id="cashNotes"
                    placeholder="Add payment notes..."
                    value={cashNotes}
                    onChange={(e) => setCashNotes(e.target.value)}
                  />
                  <p className="text-sm text-slate-600">
                    Record cash payment received from driver.
                  </p>
                </div>
              )}
              {momoEnabled && (
                <div className="space-y-2">
                  <Label htmlFor="momoPhone">Mobile Money Number</Label>
                  <Input
                    id="momoPhone"
                    placeholder="0241234567"
                    value={momoPhone}
                    onChange={(e) => setMomoPhone(e.target.value)}
                  />
                  <p className="text-sm text-slate-600">
                    Driver will receive a prompt to approve payment on their phone.
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Action Buttons */}
          {!success && (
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
                onClick={handlePayment}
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
                    {paymentMethod === "paystack" && <CreditCard className="mr-2 h-4 w-4" />}
                    {paymentMethod === "cash" && <Banknote className="mr-2 h-4 w-4" />}
                    {paymentMethod === "momo" && <Smartphone className="mr-2 h-4 w-4" />}
                    Pay {CURRENCY_SYMBOL}{balanceDue.toFixed(2)}
                  </>
                )}
              </Button>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
