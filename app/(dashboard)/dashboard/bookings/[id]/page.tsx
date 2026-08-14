import { getBookingById } from "@/lib/actions/bookings";
import { getSession } from "@/lib/rbac";
import { notFound } from "next/navigation";
import { BookingDetailsClient } from "@/components/client/booking-details-client";

export const metadata = {
  title: "Booking Details - Yardex",
};

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function BookingDetailsPage({ params }: PageProps) {
  const { id } = await params;
  const session = await getSession();
  if (!session) return null;

  const result = await getBookingById(id);
  
  if (!result.success || !result.data) {
    notFound();
  }

  return <BookingDetailsClient booking={result.data} />;
}
