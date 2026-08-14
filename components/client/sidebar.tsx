"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Truck,
  LayoutDashboard,
  CalendarDays,
  CreditCard,
  Building2,
  Users,
  UserCog,
  BarChart3,
  Settings,
  BedDouble,
  FileText,
  ChevronLeft,
  ChevronRight,
  Menu,
  X,
  LogOut,
  ToggleLeft,
} from "lucide-react";
import { authClient } from "@/lib/auth-client";

const iconMap = {
  dashboard: LayoutDashboard,
  calendar: CalendarDays,
  truck: Truck,
  bed: BedDouble,
  credit: CreditCard,
  users: Users,
  userCog: UserCog,
  building: Building2,
  chart: BarChart3,
  file: FileText,
  settings: Settings,
  toggle: ToggleLeft,
} as const;

type IconName = keyof typeof iconMap;

interface NavItem {
  name: string;
  href: string;
  icon: IconName;
}

interface SidebarProps {
  navigation: NavItem[];
  user: {
    name: string;
    role: string;
  };
  appName: string;
}

export function Sidebar({ navigation, user, appName }: SidebarProps) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = React.useState(false);
  const [mobileOpen, setMobileOpen] = React.useState(false);

  // Close mobile menu when route changes
  React.useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  return (
    <>
      {/* Mobile Header */}
      <header className="fixed top-0 left-0 right-0 z-40 flex h-14 items-center justify-between border-b bg-white px-4 lg:hidden">
        <Link href="/dashboard" className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-linear-to-br from-blue-500 to-indigo-600 text-white shadow-lg shadow-blue-500/30">
            <Truck className="h-5 w-5" />
          </div>
          <span className="text-lg font-bold text-slate-900">{appName}</span>
        </Link>
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setMobileOpen(!mobileOpen)}
          className="text-slate-600"
        >
          {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </Button>
      </header>

      {/* Mobile Overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex flex-col border-r bg-linear-to-b from-indigo-950 via-slate-900 to-slate-950 text-white transition-all duration-300",
          // Desktop: show based on collapsed state
          "max-lg:-translate-x-full",
          mobileOpen && "max-lg:translate-x-0",
          collapsed ? "lg:w-16" : "lg:w-64",
          "w-64"
        )}
      >
        {/* Header */}
        <div className={cn(
          "flex h-16 items-center border-b border-slate-700",
          collapsed ? "lg:justify-center lg:px-2" : "justify-between px-4"
        )}>
          {collapsed ? (
            <>
              {/* Mobile: always show full header */}
              <Link href="/dashboard" className="flex items-center gap-2 lg:hidden">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-linear-to-br from-blue-500 to-indigo-600 shadow-lg shadow-blue-500/30">
                  <Truck className="h-5 w-5" />
                </div>
                <span className="text-lg font-bold">{appName}</span>
              </Link>
              {/* Desktop collapsed: just icon */}
              <Link href="/dashboard" className="hidden lg:block">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-linear-to-br from-blue-500 to-indigo-600 shadow-lg shadow-blue-500/30">
                  <Truck className="h-5 w-5" />
                </div>
              </Link>
            </>
          ) : (
            <Link
              href="/dashboard"
              className="flex items-center gap-2"
            >
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-linear-to-br from-blue-500 to-indigo-600 shadow-lg shadow-blue-500/30">
                <Truck className="h-5 w-5" />
              </div>
              <span className="text-lg font-bold">{appName}</span>
            </Link>
          )}
          {/* Mobile close button */}
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setMobileOpen(false)}
            className="text-white lg:hidden"
          >
            <X className="h-5 w-5" />
          </Button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 space-y-1 overflow-y-auto px-2 py-4">
          {navigation.map((item) => {
            const Icon = iconMap[item.icon];
            const isActive = item.href === "/dashboard" 
              ? pathname === "/dashboard"
              : pathname === item.href || pathname.startsWith(`${item.href}/`);

            return (
              <Link
                key={item.name}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                  isActive
                    ? "bg-linear-to-r from-blue-600 to-indigo-600 text-white shadow-lg shadow-blue-500/25"
                    : "text-slate-300 hover:bg-white/10 hover:text-white",
                  collapsed && "lg:justify-center lg:px-2"
                )}
                title={collapsed ? item.name : undefined}
              >
                <Icon className="h-5 w-5 shrink-0" />
                <span className={cn(collapsed && "lg:hidden")}>{item.name}</span>
              </Link>
            );
          })}
        </nav>

        {/* User section */}
        <div className="border-t border-slate-700 p-4">
          <div className={cn("flex items-center gap-3", collapsed && "lg:justify-center")}>
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-600 text-sm font-medium">
              {user.name.charAt(0).toUpperCase()}
            </div>
            <div className={cn("flex-1 truncate", collapsed && "lg:hidden")}>
              <p className="text-sm font-medium">{user.name}</p>
              <p className="text-xs text-slate-400">{user.role.replace("_", " ")}</p>
            </div>
          </div>
          {/* Mobile sign out button */}
          <button
            onClick={() => authClient.signOut().then(() => window.location.href = "/auth/login")}
            className="mt-3 flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-300 hover:bg-white/10 hover:text-white lg:hidden"
          >
            <LogOut className="h-4 w-4" />
            Sign Out
          </button>
        </div>

        {/* Collapse button - desktop only */}
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setCollapsed(!collapsed)}
          className="absolute -right-3 top-20 hidden h-6 w-6 rounded-full border bg-white text-slate-600 shadow-md hover:bg-slate-100 lg:flex"
        >
          {collapsed ? (
            <ChevronRight className="h-4 w-4" />
          ) : (
            <ChevronLeft className="h-4 w-4" />
          )}
        </Button>
      </aside>

      {/* Main content spacer */}
      <div className={cn(
        "transition-all duration-300",
        // Mobile: add top padding for header
        "pt-14 lg:pt-0",
        // Desktop: add left padding for sidebar
        collapsed ? "lg:pl-16" : "lg:pl-64"
      )} />
    </>
  );
}
