import Link from "next/link";
import { AuthForm } from "@/components/client/auth-form";
import { APP_NAME } from "@/lib/constants";

export const metadata = {
  title: `Register - ${APP_NAME}`,
  description: "Create a new account",
};

export default function RegisterPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 px-4 py-12">
      <div className="w-full max-w-md space-y-8">
        <div className="text-center">
          <h1 className="text-3xl font-bold tracking-tight text-gray-900">{APP_NAME}</h1>
          <p className="mt-2 text-sm text-gray-600">
            Enterprise Truck Yard Management
          </p>
        </div>

        <div className="rounded-lg border bg-white p-8 shadow-sm">
          <h2 className="mb-6 text-xl font-semibold">Create your account</h2>
          <AuthForm mode="register" />

          <div className="mt-6 text-center text-sm">
            <p>
              Already have an account?{" "}
              <Link
                href="/auth/login"
                className="text-blue-600 hover:underline"
              >
                Sign in
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
