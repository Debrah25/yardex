"use client";

/**
 * Stats Card Component for Dashboards
 */

import { cn } from "@/lib/utils";
import {
  Truck,
  Building2,
  Coins,
  AlertTriangle,
  Clock,
  Users,
  CalendarDays,
  TrendingUp,
  BarChart3,
  CreditCard,
} from "lucide-react";

const iconMap = {
  truck: Truck,
  building: Building2,
  dollar: Coins,
  alert: AlertTriangle,
  clock: Clock,
  users: Users,
  calendar: CalendarDays,
  trending: TrendingUp,
  chart: BarChart3,
  credit: CreditCard,
} as const;

type IconName = keyof typeof iconMap;

interface StatsCardProps {
  title: string;
  value: string | number;
  description?: string;
  icon?: IconName;
  trend?: {
    value: number;
    label: string;
  };
  variant?: "default" | "success" | "warning" | "danger";
  className?: string;
}

export function StatsCard({
  title,
  value,
  description,
  icon,
  trend,
  variant = "default",
  className,
}: StatsCardProps) {
  const Icon = icon ? iconMap[icon] : null;
  const variantStyles = {
    default: "bg-white border-slate-200 shadow-sm hover:shadow-md",
    success: "bg-linear-to-br from-emerald-50 to-teal-50 border-emerald-200 shadow-sm hover:shadow-md",
    warning: "bg-linear-to-br from-amber-50 to-orange-50 border-amber-200 shadow-sm hover:shadow-md",
    danger: "bg-linear-to-br from-rose-50 to-red-50 border-rose-200 shadow-sm hover:shadow-md",
  };

  const iconStyles = {
    default: "bg-linear-to-br from-slate-100 to-slate-200 text-slate-600",
    success: "bg-linear-to-br from-emerald-100 to-teal-100 text-emerald-600",
    warning: "bg-linear-to-br from-amber-100 to-orange-100 text-amber-600",
    danger: "bg-linear-to-br from-rose-100 to-red-100 text-rose-600",
  };

  return (
    <div className={cn("rounded-xl border p-6 transition-all duration-200", variantStyles[variant], className)}>
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-muted-foreground">{title}</p>
        {Icon && (
          <div className={cn("rounded-xl p-2.5 shadow-sm", iconStyles[variant])}>
            <Icon className="h-5 w-5" />
          </div>
        )}
      </div>
      <div className="mt-3">
        <p className="text-2xl font-bold tracking-tight">{value}</p>
        {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
        {trend && (
          <p
            className={cn(
              "mt-2 text-xs font-medium",
              trend.value >= 0 ? "text-emerald-600" : "text-rose-600"
            )}
          >
            {trend.value >= 0 ? "↑" : "↓"} {Math.abs(trend.value)}% {trend.label}
          </p>
        )}
      </div>
    </div>
  );
}

interface StatsGridProps {
  children: React.ReactNode;
  columns?: 2 | 3 | 4;
}

export function StatsGrid({ children, columns = 4 }: StatsGridProps) {
  const colClasses = {
    2: "grid-cols-1 sm:grid-cols-2",
    3: "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3",
    4: "grid-cols-1 sm:grid-cols-2 lg:grid-cols-4",
  };

  return <div className={cn("grid gap-4", colClasses[columns])}>{children}</div>;
}
