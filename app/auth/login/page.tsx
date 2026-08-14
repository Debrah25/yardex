import Link from "next/link";
import { AuthForm } from "@/components/client/auth-form";
import { APP_NAME } from "@/lib/constants";
import { Truck, Shield, Clock, MapPin } from "lucide-react";

export const metadata = {
  title: `Login - ${APP_NAME}`,
  description: "Sign in to your account",
};

export default function LoginPage() {
  return (
    <div className="flex min-h-screen">
      {/* Left Panel - Branding */}
      <div className="hidden lg:flex lg:w-1/2 bg-linear-to-br from-indigo-950 via-slate-900 to-slate-950 relative overflow-hidden">
        {/* Background Pattern */}
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-20 left-10 w-72 h-72 bg-blue-500 rounded-full blur-3xl" />
          <div className="absolute bottom-20 right-10 w-96 h-96 bg-indigo-500 rounded-full blur-3xl" />
        </div>
        
        <div className="relative z-10 flex flex-col justify-between p-12 text-white">
          <div>
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-linear-to-br from-blue-500 to-indigo-600 shadow-lg shadow-blue-500/30">
                <Truck className="h-7 w-7" />
              </div>
              <span className="text-2xl font-bold">{APP_NAME}</span>
            </div>
          </div>
          
          <div className="space-y-8">
            <div>
              <h1 className="text-4xl font-bold leading-tight">
                Enterprise Truck Yard
                <br />
                <span className="text-transparent bg-clip-text bg-linear-to-r from-blue-400 to-indigo-400">
                  Management System
                </span>
              </h1>
              <p className="mt-4 text-lg text-slate-300 max-w-md">
                Streamline your operations with real-time tracking, automated billing, and comprehensive reporting.
              </p>
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div className="flex items-center gap-3 rounded-lg bg-white/5 backdrop-blur-sm p-4 border border-white/10">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-500/20">
                  <Shield className="h-5 w-5 text-emerald-400" />
                </div>
                <div>
                  <p className="font-medium">Secure</p>
                  <p className="text-sm text-slate-400">Role-based access</p>
                </div>
              </div>
              <div className="flex items-center gap-3 rounded-lg bg-white/5 backdrop-blur-sm p-4 border border-white/10">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-500/20">
                  <Clock className="h-5 w-5 text-blue-400" />
                </div>
                <div>
                  <p className="font-medium">Real-time</p>
                  <p className="text-sm text-slate-400">Live tracking</p>
                </div>
              </div>
              <div className="flex items-center gap-3 rounded-lg bg-white/5 backdrop-blur-sm p-4 border border-white/10">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-purple-500/20">
                  <MapPin className="h-5 w-5 text-purple-400" />
                </div>
                <div>
                  <p className="font-medium">Multi-branch</p>
                  <p className="text-sm text-slate-400">Centralized control</p>
                </div>
              </div>
              <div className="flex items-center gap-3 rounded-lg bg-white/5 backdrop-blur-sm p-4 border border-white/10">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-500/20">
                  <Truck className="h-5 w-5 text-amber-400" />
                </div>
                <div>
                  <p className="font-medium">Efficient</p>
                  <p className="text-sm text-slate-400">Automated billing</p>
                </div>
              </div>
            </div>
          </div>
          
          <p className="text-sm text-slate-400">
            © {new Date().getFullYear()} {APP_NAME}. All rights reserved.
          </p>
        </div>
      </div>

      {/* Right Panel - Login Form */}
      <div className="flex flex-1 items-center justify-center bg-linear-to-br from-slate-50 to-slate-100 px-4 py-12">
        <div className="w-full max-w-md space-y-8">
          {/* Mobile Logo */}
          <div className="text-center lg:hidden">
            <div className="inline-flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-linear-to-br from-blue-500 to-indigo-600 shadow-lg">
                <Truck className="h-6 w-6 text-white" />
              </div>
              <span className="text-2xl font-bold text-slate-900">{APP_NAME}</span>
            </div>
            <p className="mt-2 text-sm text-slate-600">
              Enterprise Truck Yard Management
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-xl shadow-slate-200/50">
            <div className="mb-6">
              <h2 className="text-2xl font-bold text-slate-900">Welcome back</h2>
              <p className="mt-1 text-slate-600">Sign in to your account to continue</p>
            </div>
            
            <AuthForm mode="login" />

            <div className="mt-6 space-y-3 text-center text-sm">
              <p className="text-slate-600">
                <Link
                  href="/auth/forgot-password"
                  className="font-medium text-blue-600 hover:text-blue-700 transition-colors"
                >
                  Forgot your password?
                </Link>
              </p>
            </div>
          </div>
          
          <p className="text-center text-xs text-slate-500 lg:hidden">
            © {new Date().getFullYear()} {APP_NAME}. All rights reserved.
          </p>
        </div>
      </div>
    </div>
  );
}
