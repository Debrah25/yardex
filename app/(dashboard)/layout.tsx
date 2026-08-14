import { redirect } from "next/navigation";
import { getSession } from "@/lib/rbac";
import { Sidebar } from "@/components/client/sidebar";
import { SignOutButton } from "@/components/client/auth-form";
import { APP_NAME, ROUTES } from "@/lib/constants";
import { isFeatureEnabled } from "@/lib/services/feature-flags";

type IconName = "dashboard" | "calendar" | "truck" | "bed" | "credit" | "users" | "userCog" | "building" | "chart" | "file" | "settings" | "toggle";

interface NavItem {
  name: string;
  href: string;
  icon: IconName;
  roles: string[];
}

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSession();

  if (!session) {
    redirect(ROUTES.LOGIN);
  }

  const { user } = session;

  // Check feature flags
  const [showBookings, showTrucks, showLodging, showReports, showDrivers, showAuditLogs] = await Promise.all([
    isFeatureEnabled("BOOKING_SYSTEM"),
    isFeatureEnabled("TRUCK_TICKETING"),
    isFeatureEnabled("LODGING_MANAGEMENT"),
    isFeatureEnabled("REPORTS_MODULE"),
    isFeatureEnabled("DRIVER_MANAGEMENT"),
    isFeatureEnabled("AUDIT_LOGS"),
  ]);

  const navigation: NavItem[] = [
    { name: "Dashboard", href: ROUTES.DASHBOARD, icon: "dashboard", roles: ["SUPER_ADMIN", "BRANCH_MANAGER", "GATE_OFFICER", "ACCOUNTANT"] },
    showBookings && { name: "Bookings", href: ROUTES.BOOKINGS, icon: "calendar", roles: ["SUPER_ADMIN", "BRANCH_MANAGER", "GATE_OFFICER"] },
    showTrucks && { name: "Trucks", href: ROUTES.TRUCKS, icon: "truck", roles: ["SUPER_ADMIN", "BRANCH_MANAGER", "GATE_OFFICER"] },
    showLodging && { name: "Lodging", href: ROUTES.LODGING, icon: "bed", roles: ["SUPER_ADMIN", "BRANCH_MANAGER", "GATE_OFFICER"] },
    { name: "Payments", href: ROUTES.PAYMENTS, icon: "credit", roles: ["SUPER_ADMIN", "BRANCH_MANAGER", "ACCOUNTANT"] },
    showDrivers && { name: "Drivers", href: ROUTES.DRIVERS, icon: "users", roles: ["SUPER_ADMIN", "BRANCH_MANAGER"] },
    { name: "Staff", href: ROUTES.USERS, icon: "userCog", roles: ["SUPER_ADMIN", "BRANCH_MANAGER"] },
    { name: "Branches", href: ROUTES.BRANCHES, icon: "building", roles: ["SUPER_ADMIN"] },
    showReports && { name: "Reports", href: ROUTES.REPORTS, icon: "chart", roles: ["SUPER_ADMIN", "BRANCH_MANAGER", "ACCOUNTANT"] },
    showAuditLogs && { name: "Audit Logs", href: ROUTES.AUDIT_LOGS, icon: "file", roles: ["SUPER_ADMIN"] },
    { name: "Feature Flags", href: "/dashboard/feature-flags", icon: "toggle", roles: ["SUPER_ADMIN"] },
    { name: "Settings", href: ROUTES.SETTINGS, icon: "settings", roles: ["SUPER_ADMIN", "BRANCH_MANAGER"] },
  ].filter(Boolean) as NavItem[];

  const filteredNav = navigation
    .filter((item) => item.roles.includes(user.role))
    .map(({ name, href, icon }) => ({ name, href, icon }));

  return (
    <div className="flex min-h-screen bg-slate-50">
      <Sidebar
        navigation={filteredNav}
        user={{ name: user.name, role: user.role }}
        appName={APP_NAME}
      />

      {/* Main content wrapper */}
      <div className="flex flex-1 flex-col">
        {/* Top header bar - hidden on mobile (mobile has its own header in sidebar) */}
        <header className="sticky top-0 z-30 hidden h-16 items-center justify-end gap-4 border-b bg-white px-6 shadow-sm lg:flex">
          <SignOutButton />
        </header>

        {/* Main content */}
        <main className="flex-1 p-4 sm:p-6">
          {children}
        </main>
      </div>
    </div>
  );
}
