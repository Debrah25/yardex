import { Suspense } from "react";
import { BookingPaymentCallbackClient } from "@/components/client/booking-payment-callback-client";

export default function BookingPaymentCallbackPage() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <BookingPaymentCallbackClient />
    </Suspense>
  );
}
