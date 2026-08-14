import { Suspense } from "react";
import { PaymentCallbackClient } from "@/components/client/payment-callback-client";

export const metadata = {
  title: "Payment Processing - Yardex",
};

export default function PaymentCallbackPage() {
  return (
    <Suspense fallback={<div className="flex items-center justify-center min-h-screen">Processing payment...</div>}>
      <PaymentCallbackClient />
    </Suspense>
  );
}
