"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, Building2 } from "lucide-react";
import { createBranch, updateBranch } from "@/lib/actions/branches";
import { CURRENCY_SYMBOL } from "@/lib/constants";

interface BranchData {
  id?: string;
  name: string;
  location: string;
  address?: string | null;
  phone?: string | null;
  email?: string | null;
  parkingCapacity: number;
  lodgingCapacity: number;
  parkingRate: number;
  lodgingRate: number;
}

interface BranchModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  branch?: BranchData | null;
}

export function BranchModal({ open, onOpenChange, branch }: BranchModalProps) {
  const router = useRouter();
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const isEdit = !!branch?.id;

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const formData = new FormData(e.currentTarget);
    const data = {
      name: formData.get("name") as string,
      location: formData.get("location") as string,
      address: formData.get("address") as string || undefined,
      phone: formData.get("phone") as string || undefined,
      email: formData.get("email") as string || undefined,
      parkingCapacity: parseInt(formData.get("parkingCapacity") as string) || 50,
      lodgingCapacity: parseInt(formData.get("lodgingCapacity") as string) || 20,
      parkingRate: parseFloat(formData.get("parkingRate") as string) || 20,
      lodgingRate: parseFloat(formData.get("lodgingRate") as string) || 50,
    };

    try {
      const result = isEdit
        ? await updateBranch(branch.id!, data)
        : await createBranch(data);

      if (result.success) {
        onOpenChange(false);
        router.refresh();
      } else {
        setError(result.error || "An error occurred");
      }
    } catch {
      setError("An unexpected error occurred");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader>
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-100">
              <Building2 className="h-5 w-5 text-blue-600" />
            </div>
            <div>
              <DialogTitle className="text-xl">
                {isEdit ? "Edit Branch" : "Add New Branch"}
              </DialogTitle>
              <DialogDescription>
                {isEdit
                  ? "Update branch details and capacity settings"
                  : "Create a new branch location for your yard"}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6">
          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-600">
              {error}
            </div>
          )}

          <div className="space-y-4">
            <h3 className="text-sm font-semibold text-slate-900 uppercase tracking-wide">
              Basic Information
            </h3>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="name">Branch Name *</Label>
                <Input
                  id="name"
                  name="name"
                  placeholder="e.g., Tema Main Yard"
                  defaultValue={branch?.name || ""}
                  required
                  className="h-11"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="location">Location *</Label>
                <Input
                  id="location"
                  name="location"
                  placeholder="e.g., Tema, Greater Accra"
                  defaultValue={branch?.location || ""}
                  required
                  className="h-11"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="address">Full Address</Label>
              <Input
                id="address"
                name="address"
                placeholder="e.g., 123 Industrial Road, Tema"
                defaultValue={branch?.address || ""}
                className="h-11"
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="phone">Phone Number</Label>
                <Input
                  id="phone"
                  name="phone"
                  type="tel"
                  placeholder="e.g., +233 24 123 4567"
                  defaultValue={branch?.phone || ""}
                  className="h-11"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="email">Email Address</Label>
                <Input
                  id="email"
                  name="email"
                  type="email"
                  placeholder="e.g., tema@yardex.com"
                  defaultValue={branch?.email || ""}
                  className="h-11"
                />
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <h3 className="text-sm font-semibold text-slate-900 uppercase tracking-wide">
              Capacity & Rates
            </h3>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="parkingCapacity">Parking Capacity</Label>
                <Input
                  id="parkingCapacity"
                  name="parkingCapacity"
                  type="number"
                  min="1"
                  placeholder="50"
                  defaultValue={branch?.parkingCapacity || 50}
                  className="h-11"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="lodgingCapacity">Lodging Capacity</Label>
                <Input
                  id="lodgingCapacity"
                  name="lodgingCapacity"
                  type="number"
                  min="0"
                  placeholder="20"
                  defaultValue={branch?.lodgingCapacity || 20}
                  className="h-11"
                />
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="parkingRate">Parking Rate ({CURRENCY_SYMBOL}/hour)</Label>
                <Input
                  id="parkingRate"
                  name="parkingRate"
                  type="number"
                  min="0"
                  step="0.01"
                  placeholder="20.00"
                  defaultValue={branch?.parkingRate || 20}
                  className="h-11"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="lodgingRate">Lodging Rate ({CURRENCY_SYMBOL}/night)</Label>
                <Input
                  id="lodgingRate"
                  name="lodgingRate"
                  type="number"
                  min="0"
                  step="0.01"
                  placeholder="50.00"
                  defaultValue={branch?.lodgingRate || 50}
                  className="h-11"
                />
              </div>
            </div>
          </div>

          <DialogFooter className="gap-2 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={loading}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={loading} className="min-w-[120px]">
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Saving...
                </>
              ) : isEdit ? (
                "Update Branch"
              ) : (
                "Create Branch"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
