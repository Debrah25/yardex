import Link from "next/link";
import { AuthForm } from "@/components/client/auth-form";
import { APP_NAME } from "@/lib/constants";
import { Truck, KeyRound, ArrowLeft } from "lucide-react";

export const metadata = {
  title: `Forgot Password - ${APP_NAME}`,
  description: "Reset your password",
};

export default function ForgotPasswordPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-linear-to-br from-slate-50 to-slate-100 px-4 py-12">
      <div className="w-full max-w-md space-y-8">
        {/* Logo */}
        <div className="text-center">
          <div className="inline-flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-linear-to-br from-blue-500 to-indigo-600 shadow-lg shadow-blue-500/30">
              <Truck className="h-7 w-7 text-white" />
            </div>
            <span className="text-2xl font-bold text-slate-900">{APP_NAME}</span>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-xl shadow-slate-200/50">
          <div className="mb-6 flex flex-col items-center text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-linear-to-br from-amber-100 to-orange-100 mb-4">
              <KeyRound className="h-7 w-7 text-amber-600" />
            </div>
            <h2 className="text-2xl font-bold text-slate-900">Forgot password?</h2>
            <p className="mt-2 text-slate-600">
              No worries, we'll send you reset instructions.
            </p>
          </div>
          
          <AuthForm mode="forgot-password" />

          <div className="mt-6 text-center">
            <Link 
              href="/auth/login" 
              className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900 transition-colors"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to sign in
            </Link>
          </div>
        </div>
        
        <p className="text-center text-xs text-slate-500">
          © {new Date().getFullYear()} {APP_NAME}. All rights reserved.
        </p>
      </div>
    </div>
  );
}
