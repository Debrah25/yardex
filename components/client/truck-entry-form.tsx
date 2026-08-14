"use client";

/**
 * Truck Entry Form Component
 * Used by Gate Officers to register truck entries
 */

import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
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
import { Loader2, Truck, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";

const entrySchema = z.object({
  plateNumber: z.string().min(3, "Please enter a valid plate number"),
  driverName: z.string().min(2, "Please enter driver name"),
  driverPhone: z.string().min(9, "Please enter a valid phone number"),
  company: z.string().optional(),
  purpose: z.string().optional(),
  parkingSpot: z.string().optional(),
  durationHours: z.number().min(1).max(168),
  bookingReference: z.string().optional(),
});

type EntryFormData = z.infer<typeof entrySchema>;

interface TruckEntryFormProps {
  branchId: string;
  branchName: string;
  parkingRateType?: string;
  onSubmit: (data: EntryFormData & { branchId: string; expectedExit: Date }) => Promise<{
    success: boolean;
    error?: string;
    ticketId?: string;
  }>;
  onLookupBooking?: (reference: string) => Promise<{
    found: boolean;
    data?: {
      plateNumber: string;
      driverName: string;
      driverPhone: string;
      company?: string;
    };
  }>;
}

export function TruckEntryForm({ branchId, branchName, parkingRateType = "PER_HOUR", onSubmit, onLookupBooking }: TruckEntryFormProps) {
  const isPerDay = parkingRateType === "PER_DAY";
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [isLookingUp, setIsLookingUp] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [success, setSuccess] = React.useState<{ ticketId: string } | null>(null);

  const form = useForm<EntryFormData>({
    resolver: zodResolver(entrySchema),
    defaultValues: {
      durationHours: isPerDay ? 1 : 24,
    },
  });

  const handleLookup = async () => {
    const reference = form.getValues("bookingReference");
    if (!reference || !onLookupBooking) return;

    setIsLookingUp(true);
    try {
      const result = await onLookupBooking(reference);
      if (result.found && result.data) {
        form.setValue("plateNumber", result.data.plateNumber);
        form.setValue("driverName", result.data.driverName);
        form.setValue("driverPhone", result.data.driverPhone);
        if (result.data.company) {
          form.setValue("company", result.data.company);
        }
      } else {
        setError("Booking not found. Please check the reference.");
      }
    } catch {
      setError("Failed to lookup booking");
    } finally {
      setIsLookingUp(false);
    }
  };

  const handleSubmit = async (data: EntryFormData) => {
    setIsSubmitting(true);
    setError(null);

    const expectedExit = new Date();
    if (isPerDay) {
      // Duration is in days, convert to hours
      expectedExit.setHours(expectedExit.getHours() + (data.durationHours * 24));
    } else {
      expectedExit.setHours(expectedExit.getHours() + data.durationHours);
    }

    try {
      const result = await onSubmit({ ...data, branchId, expectedExit });
      if (result.success && result.ticketId) {
        setSuccess({ ticketId: result.ticketId });
        toast.success("Truck entry recorded successfully!");
        form.reset();
      } else {
        toast.error(result.error || "Failed to record entry");
        setError(result.error || "Failed to record entry");
      }
    } catch {
      toast.error("An unexpected error occurred");
      setError("An unexpected error occurred");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (success) {
    return (
      <div className="rounded-xl border border-emerald-200 bg-linear-to-br from-emerald-50 to-teal-50 p-8 text-center shadow-sm">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100">
          <CheckCircle2 className="h-8 w-8 text-emerald-600" />
        </div>
        <h3 className="mt-4 text-xl font-semibold text-emerald-900">Entry Recorded!</h3>
        <p className="mt-2 text-emerald-700">Ticket ID:</p>
        <p className="mt-2 font-mono text-3xl font-bold text-emerald-900">{success.ticketId}</p>
        <p className="mt-4 text-sm text-emerald-600">
          The driver has been notified via WhatsApp/SMS.
        </p>
        <Button className="mt-6 bg-emerald-600 hover:bg-emerald-700" onClick={() => setSuccess(null)}>
          Record Another Entry
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-6">
      <div className="flex items-center gap-2 rounded-xl bg-linear-to-r from-blue-50 to-indigo-50 border border-blue-200 p-4">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-600">
          <Truck className="h-5 w-5 text-white" />
        </div>
        <span className="font-semibold text-blue-900">{branchName}</span>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-red-700">
          {error}
        </div>
      )}

      {/* Booking Lookup */}
      {onLookupBooking && (
        <div className="space-y-2">
          <Label>Booking Reference (Optional)</Label>
          <div className="flex gap-2">
            <Input
              {...form.register("bookingReference")}
              placeholder="Enter booking reference"
              className="w-full"
            />
            <Button
              type="button"
              variant="outline"
              onClick={handleLookup}
              disabled={isLookingUp}
            >
              {isLookingUp ? <Loader2 className="h-4 w-4 animate-spin" /> : "Lookup"}
            </Button>
          </div>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        {/* Plate Number */}
        <div className="space-y-2">
          <Label htmlFor="plateNumber">Plate Number *</Label>
          <Input
            {...form.register("plateNumber")}
            placeholder="e.g., GR-1234-20"
            className="w-full uppercase"
          />
          {form.formState.errors.plateNumber && (
            <p className="text-sm text-red-500">{form.formState.errors.plateNumber.message}</p>
          )}
        </div>

        {/* Driver Name */}
        <div className="space-y-2">
          <Label htmlFor="driverName">Driver Name *</Label>
          <Input {...form.register("driverName")} placeholder="Full name" className="w-full" />
          {form.formState.errors.driverName && (
            <p className="text-sm text-red-500">{form.formState.errors.driverName.message}</p>
          )}
        </div>

        {/* Driver Phone */}
        <div className="space-y-2">
          <Label htmlFor="driverPhone">Phone Number *</Label>
          <Input {...form.register("driverPhone")} placeholder="0XX XXX XXXX" type="tel" className="w-full" />
          {form.formState.errors.driverPhone && (
            <p className="text-sm text-red-500">{form.formState.errors.driverPhone.message}</p>
          )}
        </div>

        {/* Company */}
        <div className="space-y-2">
          <Label htmlFor="company">Company</Label>
          <Input {...form.register("company")} placeholder="Transport company" className="w-full" />
        </div>

        {/* Duration */}
        <div className="space-y-2">
          <Label htmlFor="durationHours">
            Duration ({isPerDay ? "Days" : "Hours"}) *
          </Label>
          <Select
            value={form.watch("durationHours")?.toString()}
            onValueChange={(value) => form.setValue("durationHours", parseInt(value))}
          >
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {isPerDay ? (
                // Per Day options
                <>
                  <SelectItem value="1">1 day</SelectItem>
                  <SelectItem value="2">2 days</SelectItem>
                  <SelectItem value="3">3 days</SelectItem>
                  <SelectItem value="4">4 days</SelectItem>
                  <SelectItem value="5">5 days</SelectItem>
                  <SelectItem value="7">1 week</SelectItem>
                  <SelectItem value="14">2 weeks</SelectItem>
                  <SelectItem value="30">1 month</SelectItem>
                </>
              ) : (
                // Per Hour options
                <>
                  <SelectItem value="1">1 hour</SelectItem>
                  <SelectItem value="2">2 hours</SelectItem>
                  <SelectItem value="4">4 hours</SelectItem>
                  <SelectItem value="6">6 hours</SelectItem>
                  <SelectItem value="12">12 hours</SelectItem>
                  <SelectItem value="24">24 hours (1 day)</SelectItem>
                  <SelectItem value="48">48 hours (2 days)</SelectItem>
                  <SelectItem value="72">72 hours (3 days)</SelectItem>
                  <SelectItem value="168">168 hours (1 week)</SelectItem>
                </>
              )}
            </SelectContent>
          </Select>
        </div>

        {/* Parking Spot */}
        <div className="space-y-2">
          <Label htmlFor="parkingSpot">Parking Spot</Label>
          <Input {...form.register("parkingSpot")} placeholder="e.g., A-12" className="w-full" />
        </div>

        {/* Purpose */}
        <div className="space-y-2 sm:col-span-2">
          <Label htmlFor="purpose">Purpose of Visit</Label>
          <Textarea {...form.register("purpose")} placeholder="Reason for parking" className="w-full" />
        </div>
      </div>

      <Button type="submit" className="w-full" size="lg" disabled={isSubmitting}>
        {isSubmitting ? (
          <>
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            Recording Entry...
          </>
        ) : (
          <>
            <Truck className="mr-2 h-4 w-4" />
            Record Entry
          </>
        )}
      </Button>
    </form>
  );
}
