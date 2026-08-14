"use client";

/**
 * Booking Form Component
 * Used for both online booking and walk-in registration
 */

import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { format } from "date-fns";
import { CalendarIcon, CheckCircle, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { initiatePaystackPayment } from "@/lib/actions/paystack";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { CURRENCY_SYMBOL, SERVICE_TYPE_LABELS } from "@/lib/constants";

const bookingSchema = z.object({
  branchId: z.string().min(1, "Please select a branch"),
  serviceType: z.enum(["PARKING", "LODGING", "BOTH"]),
  plateNumber: z.string().min(3, "Please enter a valid plate number"),
  driverName: z.string().min(2, "Please enter driver name"),
  driverPhone: z.string().min(9, "Please enter a valid phone number"),
  company: z.string().optional(),
  checkInDate: z.date(),
  checkOutDate: z.date(),
  roomId: z.string().optional(),
  notes: z.string().optional(),
});

type BookingFormData = z.infer<typeof bookingSchema>;

interface Branch {
  id: string;
  name: string;
  location: string;
  parkingRate: number;
  parkingRateType: string;
  lodgingRate: number;
}

interface Room {
  id: string;
  roomNumber: string;
  rate: number;
}

interface BookingFormProps {
  branches: Branch[];
  rooms?: Room[];
  onSubmit: (data: BookingFormData) => Promise<{ success: boolean; error?: string; reference?: string; bookingId?: string }>;
  onBranchChange?: (branchId: string) => void;
  isPublic?: boolean;
  defaultValues?: Partial<BookingFormData>;
  lodgingEnabled?: boolean;
}

export function BookingForm({
  branches,
  rooms = [],
  onSubmit,
  onBranchChange,
  isPublic = false,
  defaultValues,
  lodgingEnabled = true,
}: BookingFormProps) {
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [success, setSuccess] = React.useState<{ reference: string; cost: number } | null>(null);
  const [estimatedCost, setEstimatedCost] = React.useState<number>(0);
  const [paymentOption, setPaymentOption] = React.useState<"now" | "later">("later");

  const form = useForm<BookingFormData>({
    resolver: zodResolver(bookingSchema),
    defaultValues: {
      serviceType: "PARKING",
      checkInDate: new Date(),
      checkOutDate: new Date(Date.now() + 24 * 60 * 60 * 1000),
      ...defaultValues,
    },
  });

  const selectedBranch = branches.find((b) => b.id === form.watch("branchId"));
  const serviceType = form.watch("serviceType");
  const checkInDate = form.watch("checkInDate");
  const checkOutDate = form.watch("checkOutDate");

  React.useEffect(() => {
    if (selectedBranch && checkInDate && checkOutDate) {
      const hours = Math.max(1, Math.ceil((checkOutDate.getTime() - checkInDate.getTime()) / (1000 * 60 * 60)));
      const days = Math.max(1, Math.ceil(hours / 24));

      let cost = 0;
      if (serviceType === "PARKING" || serviceType === "BOTH") {
        // Use parkingRateType to determine calculation
        if (selectedBranch.parkingRateType === "PER_DAY") {
          cost += selectedBranch.parkingRate * days;
        } else {
          cost += selectedBranch.parkingRate * hours;
        }
      }
      if (serviceType === "LODGING" || serviceType === "BOTH") {
        cost += selectedBranch.lodgingRate * days;
      }
      setEstimatedCost(cost);
    }
  }, [selectedBranch, serviceType, checkInDate, checkOutDate]);

  const handleSubmit = async (data: BookingFormData) => {
    setIsSubmitting(true);
    setError(null);

    try {
      const result = await onSubmit(data);
      if (result.success && result.reference) {
        // If user chose to pay online now, initiate Paystack payment
        if (paymentOption === "now" && isPublic && result.bookingId) {
          toast.success("Booking created! Redirecting to payment...");
          
          const callbackUrl = `${window.location.origin}/book/payment-callback`;
          const paymentResult = await initiatePaystackPayment({
            branchId: data.branchId,
            amount: estimatedCost,
            email: `${data.driverPhone}@cannaland.com`, // Use phone as email placeholder
            phone: data.driverPhone,
            bookingId: result.bookingId,
            callbackUrl,
          });

          if (paymentResult.success && paymentResult.data?.authorizationUrl) {
            // Redirect to Paystack payment page
            window.location.href = paymentResult.data.authorizationUrl;
          } else {
            toast.error("Payment initialization failed. You can pay at the gate.");
            setSuccess({ reference: result.reference, cost: estimatedCost });
            form.reset();
          }
        } else {
          // Pay at gate option - just show success
          setSuccess({ reference: result.reference, cost: estimatedCost });
          toast.success("Booking created successfully!");
          form.reset();
        }
      } else {
        toast.error(result.error || "Failed to create booking");
        setError(result.error || "Failed to create booking");
      }
    } catch (err) {
      toast.error("An unexpected error occurred");
      setError("An unexpected error occurred");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (success) {
    return (
      <div className="rounded-xl border border-emerald-200 bg-linear-to-br from-emerald-50 to-teal-50 p-8 text-center shadow-sm">
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100">
          <CheckCircle className="h-8 w-8 text-emerald-600" />
        </div>
        <h3 className="text-xl font-semibold text-emerald-900">Booking Confirmed!</h3>
        <p className="mt-2 text-emerald-700">Your booking reference is:</p>
        <p className="mt-2 font-mono text-3xl font-bold text-emerald-900">{success.reference}</p>
        <div className="mt-4 rounded-lg bg-white/60 p-3">
          <p className="text-sm text-emerald-600">Estimated Amount</p>
          <p className="text-2xl font-bold text-emerald-800">
            {CURRENCY_SYMBOL}{success.cost.toFixed(2)}
          </p>
        </div>
        <p className="mt-4 text-sm text-emerald-600">
          {paymentOption === "later" 
            ? "Present this reference at the gate and pay on arrival. A confirmation has been sent to your phone."
            : "A confirmation has been sent to your phone. You can proceed to payment."}
        </p>
        <Button className="mt-6 bg-emerald-600 hover:bg-emerald-700" onClick={() => setSuccess(null)}>
          Make Another Booking
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-6">
      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-red-700">
          {error}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        {/* Branch Selection */}
        <div className="space-y-2">
          <Label htmlFor="branchId">Branch *</Label>
          <Select
            value={form.watch("branchId")}
            onValueChange={(value) => {
              form.setValue("branchId", value);
              onBranchChange?.(value);
            }}
          >
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Select a branch" />
            </SelectTrigger>
            <SelectContent>
              {branches.map((branch) => (
                <SelectItem key={branch.id} value={branch.id}>
                  {branch.name} - {branch.location}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {form.formState.errors.branchId && (
            <p className="text-sm text-red-500">{form.formState.errors.branchId.message}</p>
          )}
        </div>

        {/* Service Type */}
        <div className="space-y-2">
          <Label htmlFor="serviceType">Service Type *</Label>
          <Select
            value={form.watch("serviceType")}
            onValueChange={(value) => form.setValue("serviceType", value as BookingFormData["serviceType"])}
          >
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {Object.entries(SERVICE_TYPE_LABELS)
                .filter(([value]) => lodgingEnabled || value === "PARKING")
                .map(([value, label]) => (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                ))}
            </SelectContent>
          </Select>
        </div>

        {/* Plate Number */}
        <div className="space-y-2">
          <Label htmlFor="plateNumber">Plate Number *</Label>
          <Input
            {...form.register("plateNumber")}
            placeholder="e.g., GR-1234-20"
            className="uppercase"
          />
          {form.formState.errors.plateNumber && (
            <p className="text-sm text-red-500">{form.formState.errors.plateNumber.message}</p>
          )}
        </div>

        {/* Driver Name */}
        <div className="space-y-2">
          <Label htmlFor="driverName">Driver Name *</Label>
          <Input {...form.register("driverName")} placeholder="Full name" />
          {form.formState.errors.driverName && (
            <p className="text-sm text-red-500">{form.formState.errors.driverName.message}</p>
          )}
        </div>

        {/* Driver Phone */}
        <div className="space-y-2">
          <Label htmlFor="driverPhone">Phone Number *</Label>
          <Input {...form.register("driverPhone")} placeholder="0XX XXX XXXX" type="tel" />
          {form.formState.errors.driverPhone && (
            <p className="text-sm text-red-500">{form.formState.errors.driverPhone.message}</p>
          )}
        </div>

        {/* Company */}
        <div className="space-y-2">
          <Label htmlFor="company">Company (Optional)</Label>
          <Input {...form.register("company")} placeholder="Transport company name" />
        </div>

        {/* Check-in Date */}
        <div className="space-y-2">
          <Label>Check-in Date *</Label>
          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                className={cn(
                  "w-full justify-start text-left font-normal",
                  !checkInDate && "text-muted-foreground"
                )}
              >
                <CalendarIcon className="mr-2 h-4 w-4" />
                {checkInDate ? format(checkInDate, "PPP") : "Pick a date"}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0">
              <Calendar
                mode="single"
                selected={checkInDate}
                onSelect={(date) => date && form.setValue("checkInDate", date)}
                disabled={(date) => date < new Date(new Date().setHours(0, 0, 0, 0))}
                initialFocus
              />
            </PopoverContent>
          </Popover>
        </div>

        {/* Check-out Date */}
        <div className="space-y-2">
          <Label>Check-out Date *</Label>
          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                className={cn(
                  "w-full justify-start text-left font-normal",
                  !checkOutDate && "text-muted-foreground"
                )}
              >
                <CalendarIcon className="mr-2 h-4 w-4" />
                {checkOutDate ? format(checkOutDate, "PPP") : "Pick a date"}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0">
              <Calendar
                mode="single"
                selected={checkOutDate}
                onSelect={(date) => date && form.setValue("checkOutDate", date)}
                disabled={(date) => {
                  const today = new Date(new Date().setHours(0, 0, 0, 0));
                  const minDate = checkInDate || today;
                  return date < minDate;
                }}
                initialFocus
              />
            </PopoverContent>
          </Popover>
        </div>

        {/* Room Selection (for Lodging) */}
        {(serviceType === "LODGING" || serviceType === "BOTH") && rooms.length > 0 && (
          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="roomId">Select Room</Label>
            <Select
              value={form.watch("roomId")}
              onValueChange={(value) => form.setValue("roomId", value)}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select a room" />
              </SelectTrigger>
              <SelectContent>
                {rooms.map((room) => (
                  <SelectItem key={room.id} value={room.id}>
                    Room {room.roomNumber} - {CURRENCY_SYMBOL}{room.rate}/night
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}

        {/* Notes */}
        {!isPublic && (
          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="notes">Notes (Optional)</Label>
            <Textarea {...form.register("notes")} placeholder="Any special requests or notes" />
          </div>
        )}
      </div>

      {/* Cost Estimate */}
      {estimatedCost > 0 && (
        <div className="rounded-xl border border-blue-200 bg-linear-to-r from-blue-50 to-indigo-50 p-4 shadow-sm">
          <p className="text-sm font-medium text-blue-700">Estimated Cost</p>
          <p className="text-3xl font-bold text-blue-900">
            {CURRENCY_SYMBOL}{estimatedCost.toFixed(2)}
          </p>
          {selectedBranch && (
            <p className="mt-2 text-xs text-blue-600">
              Parking: {CURRENCY_SYMBOL}{selectedBranch.parkingRate}/{selectedBranch.parkingRateType === "PER_DAY" ? "day" : "hr"} • Lodging: {CURRENCY_SYMBOL}{selectedBranch.lodgingRate}/night
            </p>
          )}
        </div>
      )}

      {/* Payment Option */}
      {isPublic && estimatedCost > 0 && (
        <div className="space-y-3">
          <Label>Payment Option</Label>
          <div className="grid gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => setPaymentOption("later")}
              className={cn(
                "rounded-lg border-2 p-4 text-left transition-all",
                paymentOption === "later"
                  ? "border-blue-600 bg-blue-50"
                  : "border-slate-200 bg-white hover:border-slate-300"
              )}
            >
              <div className="flex items-start gap-3">
                <div className={cn(
                  "mt-0.5 h-5 w-5 rounded-full border-2 flex items-center justify-center",
                  paymentOption === "later" ? "border-blue-600" : "border-slate-300"
                )}>
                  {paymentOption === "later" && (
                    <div className="h-2.5 w-2.5 rounded-full bg-blue-600" />
                  )}
                </div>
                <div>
                  <p className="font-medium text-slate-900">Pay at Gate</p>
                  <p className="mt-1 text-sm text-slate-600">Pay when you arrive</p>
                </div>
              </div>
            </button>
            <button
              type="button"
              onClick={() => setPaymentOption("now")}
              className={cn(
                "rounded-lg border-2 p-4 text-left transition-all",
                paymentOption === "now"
                  ? "border-blue-600 bg-blue-50"
                  : "border-slate-200 bg-white hover:border-slate-300"
              )}
            >
              <div className="flex items-start gap-3">
                <div className={cn(
                  "mt-0.5 h-5 w-5 rounded-full border-2 flex items-center justify-center",
                  paymentOption === "now" ? "border-blue-600" : "border-slate-300"
                )}>
                  {paymentOption === "now" && (
                    <div className="h-2.5 w-2.5 rounded-full bg-blue-600" />
                  )}
                </div>
                <div>
                  <p className="font-medium text-slate-900">Pay Online Now</p>
                  <p className="mt-1 text-sm text-slate-600">Secure payment via Paystack</p>
                </div>
              </div>
            </button>
          </div>
        </div>
      )}

      {/* Submit Button */}
      <Button type="submit" className="w-full" disabled={isSubmitting}>
        {isSubmitting ? (
          <>
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            Processing...
          </>
        ) : paymentOption === "now" && isPublic ? (
          "Book & Pay Now"
        ) : (
          "Book Now"
        )}
      </Button>
    </form>
  );
}
