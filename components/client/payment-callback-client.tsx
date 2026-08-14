"use client";

import * as React from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { verifyPaystackPayment } from "@/lib/actions/paystack";
import { Loader2, CheckCircle2, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import Link from "next/link";

export function PaymentCallbackClient() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [status, setStatus] = React.useState<"loading" | "success" | "failed">("loading");
  const [message, setMessage] = React.useState<string>("");
  const [amount, setAmount] = React.useState<number>(0);

  React.useEffect(() => {
    const reference = searchParams.get("reference");
    
    if (!reference) {
      setStatus("failed");
      setMessage("No payment reference found");
      return;
    }

    // Verify payment
    const verifyPayment = async () => {
      try {
        const result = await verifyPaystackPayment(reference);
        
        if (result.success && result.data) {
          if (result.data.status === "success") {
            setStatus("success");
            setMessage("Payment successful!");
            setAmount(result.data.amount);
            
            // Redirect to trucks page after 3 seconds
            setTimeout(() => {
              router.push("/dashboard/trucks");
              router.refresh();
            }, 3000);
          } else {
            setStatus("failed");
            setMessage(`Payment ${result.data.status}`);
          }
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
  }, [searchParams, router]);

  return (
    <div className="flex items-center justify-center min-h-screen bg-slate-50">
      <div className="max-w-md w-full mx-4">
        <div className="rounded-xl border border-slate-200 bg-white p-8 shadow-sm text-center">
          {status === "loading" && (
            <>
              <Loader2 className="h-16 w-16 animate-spin text-blue-600 mx-auto" />
              <h2 className="mt-4 text-xl font-semibold text-slate-900">Verifying Payment</h2>
              <p className="mt-2 text-slate-600">Please wait while we confirm your payment...</p>
            </>
          )}

          {status === "success" && (
            <>
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-green-100">
                <CheckCircle2 className="h-8 w-8 text-green-600" />
              </div>
              <h2 className="mt-4 text-xl font-semibold text-green-900">Payment Successful!</h2>
              <p className="mt-2 text-slate-600">{message}</p>
              {amount > 0 && (
                <p className="mt-2 text-2xl font-bold text-green-600">₵{amount.toFixed(2)}</p>
              )}
              <p className="mt-4 text-sm text-slate-500">Redirecting you back...</p>
            </>
          )}

          {status === "failed" && (
            <>
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-red-100">
                <XCircle className="h-8 w-8 text-red-600" />
              </div>
              <h2 className="mt-4 text-xl font-semibold text-red-900">Payment Failed</h2>
              <p className="mt-2 text-slate-600">{message}</p>
              <Link href="/dashboard/trucks">
                <Button className="mt-6">
                  Return to Trucks
                </Button>
              </Link>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
