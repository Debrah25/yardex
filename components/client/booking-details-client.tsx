"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { format } from "date-fns";
import { 
  ArrowLeft, 
  Calendar, 
  User, 
  Phone, 
  Building2, 
  Truck, 
  CreditCard,
  MapPin,
  Clock,
  CheckCircle,
  XCircle,
  AlertCircle,
  Bed
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { BookingCheckInDialog } from "./booking-check-in-dialog";
import { CURRENCY_SYMBOL, SERVICE_TYPE_LABELS } from "@/lib/constants";
import { cancelBooking } from "@/lib/actions/bookings";
import { toast } from "sonner";

interface BookingDetailsProps {
  booking: {
    id: string;
    reference: string;
    branchId: string;
    branch: {
      id: string;
      name: string;
      location: string;
    };
    driverName: string;
    driverPhone: string;
    plateNumber: string;
    company?: string | null;
    serviceType: string;
    checkInDate: Date;
    checkOutDate: Date;
    estimatedCost: number;
    paidAmount: number;
    balanceDue: number;
    status: string;
    bookingType: string;
    room?: {
      id: string;
      roomNumber: string;
    } | null;
    payments?: Array<{
      id: string;
      amount: number;
      method: string;
      status: string;
      createdAt: Date;
    }>;
    createdAt: Date;
    updatedAt: Date;
  };
}

export function BookingDetailsClient({ booking }: BookingDetailsProps) {
  const router = useRouter();
  const [isCancelling, setIsCancelling] = useState(false);

  const getStatusColor = (status: string) => {
    switch (status) {
      case "PENDING":
        return "bg-yellow-100 text-yellow-800 border-yellow-200";
      case "CONFIRMED":
        return "bg-blue-100 text-blue-800 border-blue-200";
      case "ACTIVE":
        return "bg-green-100 text-green-800 border-green-200";
      case "COMPLETED":
        return "bg-gray-100 text-gray-800 border-gray-200";
      case "CANCELLED":
        return "bg-red-100 text-red-800 border-red-200";
      default:
        return "bg-gray-100 text-gray-800 border-gray-200";
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "PENDING":
        return <Clock className="h-4 w-4" />;
      case "CONFIRMED":
      case "ACTIVE":
        return <CheckCircle className="h-4 w-4" />;
      case "COMPLETED":
        return <CheckCircle className="h-4 w-4" />;
      case "CANCELLED":
        return <XCircle className="h-4 w-4" />;
      default:
        return <AlertCircle className="h-4 w-4" />;
    }
  };

  const handleCancel = async () => {
    if (!confirm("Are you sure you want to cancel this booking?")) return;
    
    setIsCancelling(true);
    try {
      const result = await cancelBooking(booking.id);
      if (result.success) {
        toast.success("Booking cancelled successfully");
        router.refresh();
      } else {
        toast.error(result.error || "Failed to cancel booking");
      }
    } catch (error) {
      toast.error("An error occurred");
    } finally {
      setIsCancelling(false);
    }
  };

  const canCheckIn = booking.status === "PENDING" || booking.status === "CONFIRMED";
  const canCancel = booking.status === "PENDING" || booking.status === "CONFIRMED";

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => router.push("/dashboard/bookings")}
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Bookings
          </Button>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Booking Details</h1>
            <p className="text-sm text-slate-500">Reference: {booking.reference}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {canCheckIn && (
            <BookingCheckInDialog
              bookingId={booking.id}
              bookingReference={booking.reference}
              plateNumber={booking.plateNumber}
              status={booking.status}
              serviceType={booking.serviceType}
              branchId={booking.branchId}
              checkInDate={booking.checkInDate}
              checkOutDate={booking.checkOutDate}
              existingRoomId={booking.room?.id}
            />
          )}
          {canCancel && (
            <Button
              variant="destructive"
              size="sm"
              onClick={handleCancel}
              disabled={isCancelling}
            >
              {isCancelling ? "Cancelling..." : "Cancel Booking"}
            </Button>
          )}
        </div>
      </div>

      {/* Status Badge */}
      <div className="flex items-center gap-2">
        <Badge className={`${getStatusColor(booking.status)} border`}>
          {getStatusIcon(booking.status)}
          <span className="ml-1">{booking.status}</span>
        </Badge>
        <Badge variant="outline">
          {booking.bookingType === "ONLINE" ? "Online Booking" : "Walk-in"}
        </Badge>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Main Details */}
        <div className="lg:col-span-2 space-y-6">
          {/* Vehicle & Driver Info */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Truck className="h-5 w-5" />
                Vehicle & Driver Information
              </CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              <div>
                <p className="text-sm text-slate-500">Plate Number</p>
                <p className="font-mono text-lg font-semibold">{booking.plateNumber}</p>
              </div>
              <div>
                <p className="text-sm text-slate-500">Driver Name</p>
                <p className="font-medium">{booking.driverName}</p>
              </div>
              <div>
                <p className="text-sm text-slate-500">Phone Number</p>
                <p className="flex items-center gap-2">
                  <Phone className="h-4 w-4 text-slate-400" />
                  {booking.driverPhone}
                </p>
              </div>
              {booking.company && (
                <div>
                  <p className="text-sm text-slate-500">Company</p>
                  <p className="flex items-center gap-2">
                    <Building2 className="h-4 w-4 text-slate-400" />
                    {booking.company}
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Service Details */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Calendar className="h-5 w-5" />
                Service Details
              </CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              <div>
                <p className="text-sm text-slate-500">Branch</p>
                <p className="flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-slate-400" />
                  <span className="font-medium">{booking.branch.name}</span>
                </p>
                <p className="text-xs text-slate-500 ml-6">{booking.branch.location}</p>
              </div>
              <div>
                <p className="text-sm text-slate-500">Service Type</p>
                <p className="font-medium">
                  {SERVICE_TYPE_LABELS[booking.serviceType as keyof typeof SERVICE_TYPE_LABELS] || booking.serviceType}
                </p>
              </div>
              <div>
                <p className="text-sm text-slate-500">Check-in Date</p>
                <p className="font-medium">{format(new Date(booking.checkInDate), "PPP")}</p>
                <p className="text-xs text-slate-500">{format(new Date(booking.checkInDate), "p")}</p>
              </div>
              <div>
                <p className="text-sm text-slate-500">Check-out Date</p>
                <p className="font-medium">{format(new Date(booking.checkOutDate), "PPP")}</p>
                <p className="text-xs text-slate-500">{format(new Date(booking.checkOutDate), "p")}</p>
              </div>
              {booking.room && (
                <div>
                  <p className="text-sm text-slate-500">Room Assigned</p>
                  <p className="flex items-center gap-2">
                    <Bed className="h-4 w-4 text-slate-400" />
                    <span className="font-medium">Room {booking.room.roomNumber}</span>
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Payment History */}
          {booking.payments && booking.payments.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <CreditCard className="h-5 w-5" />
                  Payment History
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {booking.payments.map((payment) => (
                    <div
                      key={payment.id}
                      className="flex items-center justify-between border-b pb-3 last:border-0"
                    >
                      <div>
                        <p className="font-medium">{payment.method.replace(/_/g, " ")}</p>
                        <p className="text-xs text-slate-500">
                          {format(new Date(payment.createdAt), "PPp")}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold">
                          {CURRENCY_SYMBOL}{payment.amount.toFixed(2)}
                        </p>
                        <Badge
                          variant={payment.status === "COMPLETED" ? "default" : "secondary"}
                          className="text-xs"
                        >
                          {payment.status}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Financial Summary */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CreditCard className="h-5 w-5" />
                Financial Summary
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex justify-between">
                <span className="text-slate-600">Estimated Cost</span>
                <span className="font-semibold">
                  {CURRENCY_SYMBOL}{booking.estimatedCost.toFixed(2)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">Paid Amount</span>
                <span className="font-semibold text-green-600">
                  {CURRENCY_SYMBOL}{booking.paidAmount.toFixed(2)}
                </span>
              </div>
              <div className="border-t pt-3">
                <div className="flex justify-between">
                  <span className="font-medium">Balance Due</span>
                  <span className={`font-bold text-lg ${booking.balanceDue > 0 ? "text-red-600" : "text-green-600"}`}>
                    {CURRENCY_SYMBOL}{booking.balanceDue.toFixed(2)}
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Metadata */}
          <Card>
            <CardHeader>
              <CardTitle>Booking Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div>
                <p className="text-slate-500">Created</p>
                <p className="font-medium">{format(new Date(booking.createdAt), "PPp")}</p>
              </div>
              <div>
                <p className="text-slate-500">Last Updated</p>
                <p className="font-medium">{format(new Date(booking.updatedAt), "PPp")}</p>
              </div>
              <div>
                <p className="text-slate-500">Booking ID</p>
                <p className="font-mono text-xs break-all">{booking.id}</p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
