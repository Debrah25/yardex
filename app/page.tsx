import Link from "next/link";
import { Button } from "@/components/ui/button";
import { APP_NAME, COMPANY_NAME } from "@/lib/constants";
import { Truck, Building2, Shield, Clock, CreditCard, MapPin, Users, BarChart3 } from "lucide-react";
import { isFeatureEnabled } from "@/lib/services/feature-flags";

export const dynamic = "force-dynamic";

export default async function Home() {
  const onlineBookingEnabled = await isFeatureEnabled("ONLINE_BOOKING_PORTAL");
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-slate-50">
      {/* Header */}
      <header className="border-b border-slate-200/60 bg-white/90 backdrop-blur-md sticky top-0 z-50 shadow-sm">
        <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-6">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-gradient-to-br from-blue-600 to-blue-700 p-2.5 shadow-lg">
              <Truck className="h-7 w-7 text-white" />
            </div>
            <span className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-blue-800 bg-clip-text text-transparent">{APP_NAME}</span>
          </div>
          <div className="flex items-center gap-3">
            {onlineBookingEnabled && (
              <Link href="/book">
                <Button className="bg-blue-600 hover:bg-blue-700 shadow-md">Book Now</Button>
              </Link>
            )}
            <Link href="/auth/login">
              <Button variant="outline" className="border-slate-300 hover:bg-slate-50">Staff Login</Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative mx-auto max-w-7xl px-6 py-24 text-center overflow-hidden">
        <div className="absolute inset-0 -z-10">
          <div className="absolute top-20 left-1/4 w-96 h-96 bg-blue-200/30 rounded-full blur-3xl"></div>
          <div className="absolute bottom-20 right-1/4 w-96 h-96 bg-purple-200/20 rounded-full blur-3xl"></div>
        </div>
        <div className="inline-block mb-4 px-4 py-2 bg-blue-100 text-blue-700 rounded-full text-sm font-semibold">
          🚛 Trusted by Leading Transport Companies
        </div>
        <h1 className="text-5xl font-extrabold tracking-tight text-slate-900 sm:text-6xl md:text-7xl">
          Modern Truck Yard
          <span className="block mt-2 bg-gradient-to-r from-blue-600 via-blue-700 to-purple-600 bg-clip-text text-transparent">Management Platform</span>
        </h1>
        <p className="mx-auto mt-8 max-w-3xl text-xl text-slate-600 leading-relaxed">
          {COMPANY_NAME} delivers enterprise-grade truck parking and driver lodging management. 
          Streamline operations with real-time tracking, automated workflows, and multi-branch support.
        </p>
        <div className="mt-12 flex flex-col gap-4 sm:flex-row sm:justify-center">
          {onlineBookingEnabled && (
            <Link href="/book">
              <Button size="lg" className="w-full sm:w-auto bg-blue-600 hover:bg-blue-700 shadow-lg hover:shadow-xl transition-all px-8 py-6 text-lg">
                <Truck className="mr-2 h-6 w-6" />
                Book Parking or Lodging
              </Button>
            </Link>
          )}
          <Link href="/auth/login">
            <Button size="lg" variant="outline" className="w-full sm:w-auto border-2 border-slate-300 hover:bg-slate-50 px-8 py-6 text-lg">
              Access Dashboard
            </Button>
          </Link>
        </div>
        <div className="mt-16 grid grid-cols-3 gap-8 max-w-3xl mx-auto">
          <div className="text-center">
            <div className="text-3xl font-bold text-blue-600">24/7</div>
            <div className="text-sm text-slate-600 mt-1">Available</div>
          </div>
          <div className="text-center">
            <div className="text-3xl font-bold text-blue-600">Multi</div>
            <div className="text-sm text-slate-600 mt-1">Branch Support</div>
          </div>
          <div className="text-center">
            <div className="text-3xl font-bold text-blue-600">Real-time</div>
            <div className="text-sm text-slate-600 mt-1">Tracking</div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="bg-white py-24">
        <div className="mx-auto max-w-7xl px-6">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-slate-900 mb-4">
              Complete Yard Management Solution
            </h2>
            <p className="mx-auto max-w-2xl text-lg text-slate-600">
              Everything you need to manage multi-branch truck yards efficiently
            </p>
          </div>

          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
            <FeatureCard
              icon={Building2}
              title="Multi-Branch Support"
              description="Manage multiple yard locations from a central dashboard. Branch-specific pricing, capacity, and staff."
            />
            <FeatureCard
              icon={MapPin}
              title="Real-Time Tracking"
              description="Track truck entries, exits, and overstays in real-time. Automatic alerts and notifications."
            />
            <FeatureCard
              icon={CreditCard}
              title="Mobile Money Payments"
              description="Accept MTN, Vodafone, and AirtelTigo Mobile Money. Cash payments with receipts."
            />
            <FeatureCard
              icon={Shield}
              title="Role-Based Access"
              description="Super Admin, Branch Manager, Gate Officer, and Accountant roles with specific permissions."
            />
            <FeatureCard
              icon={Users}
              title="Driver Management"
              description="Track driver visits, loyalty points, and manage blacklists. Complete driver history."
            />
            <FeatureCard
              icon={BarChart3}
              title="Analytics & Reports"
              description="Comprehensive reports on revenue, occupancy, and operations. Export data for analysis."
            />
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="relative bg-gradient-to-br from-blue-600 via-blue-700 to-purple-700 py-20 overflow-hidden">
        <div className="absolute inset-0 bg-grid-white/10"></div>
        <div className="relative mx-auto max-w-4xl px-6 text-center">
          <h2 className="text-4xl font-bold text-white mb-4">Ready to Get Started?</h2>
          <p className="mt-4 text-xl text-blue-100">
            Book your parking or lodging space now. Available 24/7 with instant confirmation.
          </p>
          {onlineBookingEnabled && (
            <div className="mt-10">
              <Link href="/book">
                <Button size="lg" className="bg-white text-blue-600 hover:bg-blue-50 shadow-xl hover:shadow-2xl transition-all px-10 py-7 text-lg font-semibold">
                  <Truck className="mr-2 h-6 w-6" />
                  Book Online Now
                </Button>
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-slate-900 py-12 text-slate-400">
        <div className="mx-auto max-w-7xl px-6">
          <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
            <div className="flex items-center gap-3">
              <div className="rounded-lg bg-gradient-to-br from-blue-600 to-blue-700 p-2">
                <Truck className="h-5 w-5 text-white" />
              </div>
              <span className="text-lg font-bold text-white">{APP_NAME}</span>
            </div>
            <p className="text-sm">
              © {new Date().getFullYear()} {COMPANY_NAME}. All rights reserved.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}

function FeatureCard({
  icon: Icon,
  title,
  description,
}: {
  icon: React.ElementType;
  title: string;
  description: string;
}) {
  return (
    <div className="group relative rounded-2xl border border-slate-200 bg-white p-8 shadow-sm hover:shadow-xl transition-all duration-300 hover:-translate-y-1">
      <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-blue-600 shadow-lg group-hover:shadow-blue-500/50 transition-shadow">
        <Icon className="h-7 w-7 text-white" />
      </div>
      <h3 className="mt-6 text-xl font-bold text-slate-900">{title}</h3>
      <p className="mt-3 text-slate-600 leading-relaxed">{description}</p>
    </div>
  );
}
