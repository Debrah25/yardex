"use client";

import { useEffect, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { verifyPaystackPayment } from "@/lib/actions/paystack";
import { CheckCircle, XCircle, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { COMPANY_NAME } from "@/lib/constants";

export function BookingPaymentCallbackClient() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [status, setStatus] = useState<"loading" | "success" | "failed">("loading");
  const [message, setMessage] = useState("");
  const [reference, setReference] = useState("");

  useEffect(() => {
    const verifyPayment = async () => {
      const ref = searchParams.get("reference");
      
      if (!ref) {
        setStatus("failed");
        setMessage("No payment reference found");
        return;
      }

      try {
        const result = await verifyPaystackPayment(ref);
        
        if (result.success) {
          setStatus("success");
          setMessage("Payment successful! Your booking is confirmed.");
          // Use booking reference if available, otherwise fall back to payment reference
          setReference(result.data?.bookingReference || ref);
        } else {
          setStatus("failed");
          setMessage(result.error || "Payment verification failed");
        }
      } catch (error) {
        setStatus("failed");
        setMessage("An error occurred while verifying payment");
      }
    };

    verifyPayment();
  }, [searchParams]);

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-lg shadow-lg p-8">
        {status === "loading" && (
          <div className="text-center">
            <Loader2 className="h-16 w-16 animate-spin text-blue-600 mx-auto mb-4" />
            <h2 className="text-xl font-semibold text-gray-900 mb-2">
              Verifying Payment
            </h2>
            <p className="text-gray-600">Please wait while we confirm your payment...</p>
          </div>
        )}

        {status === "success" && (
          <div className="text-center">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-green-100">
              <CheckCircle className="h-10 w-10 text-green-600" />
            </div>
            <h2 className="text-2xl font-bold text-green-900 mb-2">
              Payment Successful!
            </h2>
            <p className="text-gray-600 mb-4">{message}</p>
            {reference && (
              <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-6">
                <p className="text-sm text-green-700 mb-1">Booking Reference</p>
                <p className="text-xl font-mono font-bold text-green-900">{reference}</p>
              </div>
            )}
            <p className="text-sm text-gray-600 mb-6">
              A confirmation has been sent to your phone. Present your booking reference at the gate.
            </p>
            <div className="space-y-3">
              <Button 
                onClick={() => router.push("/book")} 
                className="w-full bg-green-600 hover:bg-green-700"
              >
                Make Another Booking
              </Button>
              <Button 
                onClick={() => window.print()} 
                variant="outline"
                className="w-full"
              >
                Print Confirmation
              </Button>
            </div>
          </div>
        )}

        {status === "failed" && (
          <div className="text-center">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-red-100">
              <XCircle className="h-10 w-10 text-red-600" />
            </div>
            <h2 className="text-2xl font-bold text-red-900 mb-2">
              Payment Failed
            </h2>
            <p className="text-gray-600 mb-6">{message}</p>
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-6">
              <p className="text-sm text-yellow-800">
                Don't worry! Your booking may still be valid. You can pay at the gate when you arrive.
              </p>
            </div>
            <div className="space-y-3">
              <Button 
                onClick={() => router.push("/book")} 
                className="w-full"
              >
                Try Again
              </Button>
              <Button 
                onClick={() => router.push("/")} 
                variant="outline"
                className="w-full"
              >
                Go to Homepage
              </Button>
            </div>
          </div>
        )}

        <div className="mt-8 pt-6 border-t text-center">
          <p className="text-sm text-gray-500">{COMPANY_NAME}</p>
        </div>
      </div>
    </div>
  );
}
