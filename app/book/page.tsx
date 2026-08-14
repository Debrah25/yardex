import { getActiveBranches, getAvailableRooms } from "@/lib/actions/branches";
import { createPublicBooking } from "@/lib/actions/bookings";
import { BookingForm } from "@/components/client/booking-form";
import { APP_NAME, COMPANY_NAME } from "@/lib/constants";
import { Truck } from "lucide-react";
import type { ServiceType } from "@/lib/generated/prisma/client";
import { isFeatureEnabled } from "@/lib/services/feature-flags";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export const metadata = {
  title: `Book Online - ${APP_NAME}`,
  description: "Book parking or lodging at The Cannaland Terminal",
};

export default async function PublicBookingPage() {
  // Check if online booking portal is enabled
  const onlineBookingEnabled = await isFeatureEnabled("ONLINE_BOOKING_PORTAL");
  if (!onlineBookingEnabled) {
    redirect("/");
  }

  const [branches, lodgingEnabled] = await Promise.all([
    getActiveBranches(),
    isFeatureEnabled("LODGING_MANAGEMENT"),
  ]);

  async function handleSubmit(data: {
    branchId: string;
    serviceType: "PARKING" | "LODGING" | "BOTH";
    plateNumber: string;
    driverName: string;
    driverPhone: string;
    company?: string;
    checkInDate: Date;
    checkOutDate: Date;
    roomId?: string;
  }) {
    "use server";

    const result = await createPublicBooking({
      branchId: data.branchId,
      serviceType: data.serviceType as ServiceType,
      plateNumber: data.plateNumber,
      driverName: data.driverName,
      driverPhone: data.driverPhone,
      company: data.company,
      checkInDate: data.checkInDate,
      checkOutDate: data.checkOutDate,
      roomId: data.roomId,
    });

    return {
      success: result.success,
      error: result.error,
      reference: result.data?.reference,
      bookingId: result.data?.bookingId,
    };
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="border-b bg-white">
        <div className="mx-auto flex h-16 max-w-4xl items-center justify-between px-4">
          <div className="flex items-center gap-2">
            <Truck className="h-6 w-6 text-blue-600" />
            <span className="text-lg font-bold">{COMPANY_NAME}</span>
          </div>
          <a
            href="/auth/login"
            className="text-sm text-blue-600 hover:underline"
          >
            Staff Login
          </a>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-4xl px-4 py-12">
        <div className="mb-8 text-center">
          <h1 className="text-3xl font-bold text-gray-900">Book Your Space</h1>
          <p className="mt-2 text-gray-600">
            Reserve parking or lodging at any of our branches
          </p>
        </div>

        <div className="mx-auto max-w-2xl rounded-lg border bg-white p-8 shadow-sm">
          <BookingForm
            branches={branches}
            onSubmit={handleSubmit}
            isPublic={true}
            lodgingEnabled={lodgingEnabled}
          />
        </div>

        {/* Info Section */}
        <div className={`mt-12 grid gap-6 ${lodgingEnabled ? "sm:grid-cols-3" : "sm:grid-cols-2"}`}>
          <div className="rounded-lg border bg-white p-6 text-center">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-blue-100">
              <span className="text-2xl">🚛</span>
            </div>
            <h3 className="font-semibold">Secure Parking</h3>
            <p className="mt-2 text-sm text-gray-600">
              24/7 monitored parking for trucks of all sizes
            </p>
          </div>
          {lodgingEnabled && (
            <div className="rounded-lg border bg-white p-6 text-center">
              <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-green-100">
                <span className="text-2xl">🛏️</span>
              </div>
              <h3 className="font-semibold">Driver Lodging</h3>
              <p className="mt-2 text-sm text-gray-600">
                Comfortable rooms for drivers to rest
              </p>
            </div>
          )}
          <div className="rounded-lg border bg-white p-6 text-center">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-purple-100">
              <span className="text-2xl">📱</span>
            </div>
            <h3 className="font-semibold">WhatsApp Booking</h3>
            <p className="mt-2 text-sm text-gray-600">
              Book directly via WhatsApp - just send BOOK
            </p>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t bg-white py-8">
        <div className="mx-auto max-w-4xl px-4 text-center text-sm text-gray-600">
          <p>© {new Date().getFullYear()} {COMPANY_NAME}. All rights reserved.</p>
          <p className="mt-2">
            For support, contact us via WhatsApp or call our hotline.
          </p>
        </div>
      </footer>
    </div>
  );
}
