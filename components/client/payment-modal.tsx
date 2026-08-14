"use client";

/**
 * Payment Modal Component
 * Handles cash and MoMo payments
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Loader2, Banknote, Smartphone, CheckCircle2 } from "lucide-react";
import { CURRENCY_SYMBOL, PAYMENT_METHOD_LABELS } from "@/lib/constants";

interface PaymentModalProps {
  open: boolean;
  onClose: () => void;
  amount: number;
  reference: string;
  type: "booking" | "truckEntry" | "lodging";
  entityId: string;
  branchId: string;
  driverPhone?: string;
  onPaymentComplete?: () => void;
  onCashPayment: (data: {
    branchId: string;
    amount: number;
    bookingId?: string;
    truckEntryId?: string;
    lodgingId?: string;
    notes?: string;
  }) => Promise<{ success: boolean; error?: string; receiptNumber?: string }>;
  onMoMoPayment: (data: {
    branchId: string;
    amount: number;
    phone: string;
    bookingId?: string;
    truckEntryId?: string;
    lodgingId?: string;
  }) => Promise<{ success: boolean; error?: string; reference?: string }>;
}

export function PaymentModal({
  open,
  onClose,
  amount,
  reference,
  type,
  entityId,
  branchId,
  driverPhone = "",
  onPaymentComplete,
  onCashPayment,
  onMoMoPayment,
}: PaymentModalProps) {
  const [paymentType, setPaymentType] = React.useState<"cash" | "momo">("cash");
  const [isProcessing, setIsProcessing] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [success, setSuccess] = React.useState<{ type: string; reference: string } | null>(null);

  const [cashAmount, setCashAmount] = React.useState(amount.toString());
  const [cashNotes, setCashNotes] = React.useState("");

  const [momoPhone, setMomoPhone] = React.useState(driverPhone);
  const [momoAmount, setMomoAmount] = React.useState(amount.toString());

  React.useEffect(() => {
    setCashAmount(amount.toString());
    setMomoAmount(amount.toString());
  }, [amount]);

  React.useEffect(() => {
    setMomoPhone(driverPhone);
  }, [driverPhone]);

  const handleCashPayment = async () => {
    setIsProcessing(true);
    setError(null);

    const paymentAmount = parseFloat(cashAmount);
    if (isNaN(paymentAmount) || paymentAmount <= 0) {
      setError("Please enter a valid amount");
      setIsProcessing(false);
      return;
    }

    try {
      const result = await onCashPayment({
        branchId,
        amount: paymentAmount,
        [type === "booking" ? "bookingId" : type === "truckEntry" ? "truckEntryId" : "lodgingId"]: entityId,
        notes: cashNotes,
      });

      if (result.success) {
        setSuccess({ type: "Cash", reference: result.receiptNumber || reference });
        onPaymentComplete?.();
      } else {
        setError(result.error || "Payment failed");
      }
    } catch {
      setError("An unexpected error occurred");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleMoMoPayment = async () => {
    setIsProcessing(true);
    setError(null);

    const paymentAmount = parseFloat(momoAmount);
    if (isNaN(paymentAmount) || paymentAmount <= 0) {
      setError("Please enter a valid amount");
      setIsProcessing(false);
      return;
    }

    if (!momoPhone || momoPhone.length < 9) {
      setError("Please enter a valid phone number");
      setIsProcessing(false);
      return;
    }

    try {
      const result = await onMoMoPayment({
        branchId,
        amount: paymentAmount,
        phone: momoPhone,
        [type === "booking" ? "bookingId" : type === "truckEntry" ? "truckEntryId" : "lodgingId"]: entityId,
      });

      if (result.success) {
        setSuccess({ type: "MoMo", reference: result.reference || reference });
        onPaymentComplete?.();
      } else {
        setError(result.error || "Payment initiation failed");
      }
    } catch {
      setError("An unexpected error occurred");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleClose = () => {
    setError(null);
    setSuccess(null);
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Process Payment</DialogTitle>
          <DialogDescription>
            Reference: {reference} • Amount Due: {CURRENCY_SYMBOL}{amount.toFixed(2)}
          </DialogDescription>
        </DialogHeader>

        {success ? (
          <div className="py-6 text-center">
            <CheckCircle2 className="mx-auto h-12 w-12 text-green-600" />
            <h3 className="mt-4 text-lg font-semibold text-green-900">Payment Recorded!</h3>
            <p className="mt-2 text-green-700">{success.type} Payment</p>
            <p className="mt-1 font-mono text-lg">{success.reference}</p>
            <Button className="mt-6" onClick={handleClose}>
              Close
            </Button>
          </div>
        ) : (
          <>
            {error && (
              <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                {error}
              </div>
            )}

            <Tabs value={paymentType} onValueChange={(v) => setPaymentType(v as "cash" | "momo")}>
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="cash" className="flex items-center gap-2">
                  <Banknote className="h-4 w-4" />
                  Cash
                </TabsTrigger>
                <TabsTrigger value="momo" className="flex items-center gap-2">
                  <Smartphone className="h-4 w-4" />
                  Mobile Money
                </TabsTrigger>
              </TabsList>

              <TabsContent value="cash" className="space-y-4 pt-4">
                <div className="space-y-2">
                  <Label>Amount Received</Label>
                  <Input
                    type="number"
                    value={cashAmount}
                    onChange={(e) => setCashAmount(e.target.value)}
                    placeholder="Enter amount"
                  />
                  <p className="text-xs text-muted-foreground">
                    Enter partial amount for partial payment
                  </p>
                </div>
                <div className="space-y-2">
                  <Label>Notes (Optional)</Label>
                  <Input
                    value={cashNotes}
                    onChange={(e) => setCashNotes(e.target.value)}
                    placeholder="Payment notes"
                  />
                </div>
                <Button
                  className="w-full"
                  onClick={handleCashPayment}
                  disabled={isProcessing}
                >
                  {isProcessing ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Processing...
                    </>
                  ) : (
                    <>
                      <Banknote className="mr-2 h-4 w-4" />
                      Record Cash Payment
                    </>
                  )}
                </Button>
              </TabsContent>

              <TabsContent value="momo" className="space-y-4 pt-4">
                <div className="space-y-2">
                  <Label>Phone Number</Label>
                  <Input
                    type="tel"
                    value={momoPhone}
                    onChange={(e) => setMomoPhone(e.target.value)}
                    placeholder="0XX XXX XXXX"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Amount</Label>
                  <Input
                    type="number"
                    value={momoAmount}
                    onChange={(e) => setMomoAmount(e.target.value)}
                    placeholder="Enter amount"
                  />
                </div>
                <p className="text-xs text-muted-foreground">
                  A payment prompt will be sent to the phone number
                </p>
                <Button
                  className="w-full"
                  onClick={handleMoMoPayment}
                  disabled={isProcessing}
                >
                  {isProcessing ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Initiating...
                    </>
                  ) : (
                    <>
                      <Smartphone className="mr-2 h-4 w-4" />
                      Send Payment Request
                    </>
                  )}
                </Button>
              </TabsContent>
            </Tabs>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
