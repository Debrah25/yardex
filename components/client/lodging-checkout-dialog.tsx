"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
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
import { toast } from "sonner";
import { Loader2, CreditCard, Banknote, CheckCircle } from "lucide-react";
import { checkOutLodging, recordLodgingPayment } from "@/lib/actions/lodging";
import { initiatePaystackPayment } from "@/lib/actions/paystack";
import { CURRENCY_SYMBOL } from "@/lib/constants";
import { format } from "date-fns";

interface LodgingCheckoutDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  lodging: {
    id: string;
    guestName: string;
    guestPhone: string;
    checkIn: Date | string;
    expectedCheckOut: Date | string;
    nightsBooked: number;
    totalCharge: number;
    paidAmount: number;
    room: { id: string; roomNumber: string };
    branch: { id: string; name: string };
    branchId?: string;
  };
  enabledPaymentMethods?: {
    cash: boolean;
    paystack: boolean;
  };
}

export function LodgingCheckoutDialog({
  open,
  onOpenChange,
  lodging,
  enabledPaymentMethods = { cash: false, paystack: true },
}: LodgingCheckoutDialogProps) {
  const router = useRouter();
  const [step, setStep] = React.useState<"summary" | "payment" | "success">("summary");
  const [paymentMethod, setPaymentMethod] = React.useState<"CASH" | "PAYSTACK" | "">("")
  const [paymentAmount, setPaymentAmount] = React.useState<string>("");
  const [isProcessing, setIsProcessing] = React.useState(false);

  // Feature flags
  const cashEnabled = enabledPaymentMethods.cash;
  const paystackEnabled = enabledPaymentMethods.paystack;
  const enabledCount = [cashEnabled, paystackEnabled].filter(Boolean).length;

  const balanceDue = lodging.totalCharge - lodging.paidAmount;
  const isFullyPaid = balanceDue <= 0;

  // Calculate actual nights stayed
  const checkInDate = new Date(lodging.checkIn);
  const now = new Date();
  const actualNights = Math.max(1, Math.ceil((now.getTime() - checkInDate.getTime()) / (1000 * 60 * 60 * 24)));
  const overstayNights = Math.max(0, actualNights - lodging.nightsBooked);

  // Reset state when dialog opens
  React.useEffect(() => {
    if (open) {
      setStep("summary");
      // Set default payment method based on enabled flags
      if (paystackEnabled) {
        setPaymentMethod("PAYSTACK");
      } else if (cashEnabled) {
        setPaymentMethod("CASH");
      } else {
        setPaymentMethod("");
      }
      setPaymentAmount(balanceDue.toFixed(2));
    }
  }, [open, balanceDue, cashEnabled, paystackEnabled]);

  const handleProceedToPayment = () => {
    setStep("payment");
  };

  const handlePayment = async () => {
    if (!paymentMethod) {
      toast.error("Please select a payment method");
      return;
    }

    const amount = parseFloat(paymentAmount);
    if (isNaN(amount) || amount <= 0) {
      toast.error("Please enter a valid amount");
      return;
    }

    setIsProcessing(true);

    try {
      if (paymentMethod === "PAYSTACK") {
        // Initiate Paystack payment
        const callbackUrl = `${window.location.origin}/dashboard/payments/callback`;
        const result = await initiatePaystackPayment({
          branchId: lodging.branchId || lodging.branch.id,
          amount,
          email: `${lodging.guestPhone}@guest.yardex.com`,
          lodgingId: lodging.id,
          callbackUrl,
        });

        if (result.success && result.data?.authorizationUrl) {
          window.location.href = result.data.authorizationUrl;
        } else {
          toast.error(result.error || "Failed to initiate payment");
        }
      } else if (paymentMethod === "CASH") {
        // Record cash payment
        const result = await recordLodgingPayment(lodging.id, {
          amount,
          method: "CASH",
        });

        if (result.success) {
          toast.success("Payment recorded successfully");
          // Check if fully paid now
          if (lodging.paidAmount + amount >= lodging.totalCharge) {
            // Proceed to checkout
            const checkoutResult = await checkOutLodging(lodging.id);
            if (checkoutResult.success) {
              setStep("success");
            } else {
              toast.error(checkoutResult.error || "Failed to complete checkout");
            }
          } else {
            // Partial payment - refresh and show updated balance
            router.refresh();
            onOpenChange(false);
          }
        } else {
          toast.error(result.error || "Failed to record payment");
        }
      }
    } catch (error) {
      toast.error("An error occurred during payment");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleCheckoutWithoutPayment = async () => {
    setIsProcessing(true);
    try {
      const result = await checkOutLodging(lodging.id);
      if (result.success) {
        setStep("success");
      } else {
        toast.error(result.error || "Failed to complete checkout");
      }
    } catch (error) {
      toast.error("An error occurred");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleClose = () => {
    if (step === "success") {
      router.refresh();
    }
    onOpenChange(false);
    setStep("summary");
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md">
        {step === "summary" && (
          <>
            <DialogHeader>
              <DialogTitle>Checkout Guest</DialogTitle>
              <DialogDescription>
                Review charges before completing checkout
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-4">
              {/* Guest Info */}
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                <div className="grid gap-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Guest</span>
                    <span className="font-medium">{lodging.guestName}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Room</span>
                    <span className="font-medium">Room {lodging.room.roomNumber}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Check-in</span>
                    <span className="font-medium">
                      {format(new Date(lodging.checkIn), "dd/MM/yyyy HH:mm")}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Nights Booked</span>
                    <span className="font-medium">{lodging.nightsBooked}</span>
                  </div>
                  {overstayNights > 0 && (
                    <div className="flex justify-between text-amber-600">
                      <span>Overstay Nights</span>
                      <span className="font-medium">+{overstayNights}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Charges */}
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-slate-500">Total Charge</span>
                  <span className="font-medium">{CURRENCY_SYMBOL}{lodging.totalCharge.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-slate-500">Paid Amount</span>
                  <span className="font-medium text-green-600">
                    -{CURRENCY_SYMBOL}{lodging.paidAmount.toFixed(2)}
                  </span>
                </div>
                <div className="border-t pt-2">
                  <div className="flex justify-between">
                    <span className="font-medium">Balance Due</span>
                    <span className={`text-lg font-bold ${balanceDue > 0 ? "text-red-600" : "text-green-600"}`}>
                      {CURRENCY_SYMBOL}{balanceDue.toFixed(2)}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <DialogFooter className="flex-col gap-2 sm:flex-row">
              <Button variant="outline" onClick={handleClose}>
                Cancel
              </Button>
              {isFullyPaid ? (
                <Button onClick={handleCheckoutWithoutPayment} disabled={isProcessing}>
                  {isProcessing ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Processing...
                    </>
                  ) : (
                    "Complete Checkout"
                  )}
                </Button>
              ) : (
                <Button onClick={handleProceedToPayment}>
                  Proceed to Payment
                </Button>
              )}
            </DialogFooter>
          </>
        )}

        {step === "payment" && (
          <>
            <DialogHeader>
              <DialogTitle>Payment</DialogTitle>
              <DialogDescription>
                Balance due: {CURRENCY_SYMBOL}{balanceDue.toFixed(2)}
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-4">
              {/* Payment Method Selection */}
              {enabledCount === 0 ? (
                <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-center text-amber-700">
                  No payment methods are enabled. Please contact admin.
                </div>
              ) : enabledCount === 1 ? (
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-600">Payment Method:</span>
                    <span className="flex items-center gap-2 font-medium">
                      {paystackEnabled && (
                        <><CreditCard className="h-4 w-4" /> Mobile Money (Paystack)</>
                      )}
                      {cashEnabled && !paystackEnabled && (
                        <><Banknote className="h-4 w-4" /> Cash</>
                      )}
                    </span>
                  </div>
                </div>
              ) : (
                <div className="space-y-2">
                  <Label>Payment Method</Label>
                  <Select value={paymentMethod} onValueChange={(v) => setPaymentMethod(v as "CASH" | "PAYSTACK")}>
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Select payment method" />
                    </SelectTrigger>
                    <SelectContent>
                      {cashEnabled && (
                        <SelectItem value="CASH">
                          <div className="flex items-center gap-2">
                            <Banknote className="h-4 w-4" />
                            Cash
                          </div>
                        </SelectItem>
                      )}
                      {paystackEnabled && (
                        <SelectItem value="PAYSTACK">
                          <div className="flex items-center gap-2">
                            <CreditCard className="h-4 w-4" />
                            Mobile Money (Paystack)
                          </div>
                        </SelectItem>
                      )}
                    </SelectContent>
                  </Select>
                </div>
              )}

              <div className="space-y-2">
                <Label htmlFor="amount">Amount ({CURRENCY_SYMBOL})</Label>
                <Input
                  id="amount"
                  type="number"
                  min="0"
                  step="0.01"
                  value={paymentAmount}
                  onChange={(e) => setPaymentAmount(e.target.value)}
                />
              </div>
            </div>

            <DialogFooter className="flex-col gap-2 sm:flex-row">
              <Button variant="outline" onClick={() => setStep("summary")}>
                Back
              </Button>
              <Button onClick={handlePayment} disabled={isProcessing || !paymentMethod || enabledCount === 0}>
                {isProcessing ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Processing...
                  </>
                ) : (
                  "Pay & Checkout"
                )}
              </Button>
            </DialogFooter>
          </>
        )}

        {step === "success" && (
          <>
            <DialogHeader>
              <DialogTitle>Checkout Complete</DialogTitle>
            </DialogHeader>

            <div className="flex flex-col items-center justify-center py-8">
              <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-green-100">
                <CheckCircle className="h-8 w-8 text-green-600" />
              </div>
              <p className="text-center text-slate-600">
                Guest has been successfully checked out.
                <br />
                Room {lodging.room.roomNumber} is now available.
              </p>
            </div>

            <DialogFooter>
              <Button onClick={handleClose} className="w-full">
                Done
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
