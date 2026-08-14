"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Clock,
  Truck,
  X,
  ChevronRight,
  Bell,
  AlertCircle,
  Info,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { CURRENCY_SYMBOL } from "@/lib/constants";

export interface Alert {
  id: string;
  type: "overstay" | "payment_due" | "capacity" | "expiring" | "info";
  severity: "critical" | "warning" | "info";
  title: string;
  message: string;
  timestamp?: Date | string;
  link?: string;
  linkText?: string;
  data?: {
    plateNumber?: string;
    driverName?: string;
    amount?: number;
    hours?: number;
    branchName?: string;
  };
}

interface AlertsPanelProps {
  alerts: Alert[];
  title?: string;
  maxItems?: number;
  showViewAll?: boolean;
  viewAllLink?: string;
  onDismiss?: (id: string) => void;
  className?: string;
}

const alertConfig = {
  overstay: {
    icon: Clock,
    bgColor: "bg-red-50",
    borderColor: "border-red-200",
    iconBg: "bg-red-100",
    iconColor: "text-red-600",
    titleColor: "text-red-800",
  },
  payment_due: {
    icon: AlertCircle,
    bgColor: "bg-amber-50",
    borderColor: "border-amber-200",
    iconBg: "bg-amber-100",
    iconColor: "text-amber-600",
    titleColor: "text-amber-800",
  },
  capacity: {
    icon: AlertTriangle,
    bgColor: "bg-orange-50",
    borderColor: "border-orange-200",
    iconBg: "bg-orange-100",
    iconColor: "text-orange-600",
    titleColor: "text-orange-800",
  },
  expiring: {
    icon: Clock,
    bgColor: "bg-blue-50",
    borderColor: "border-blue-200",
    iconBg: "bg-blue-100",
    iconColor: "text-blue-600",
    titleColor: "text-blue-800",
  },
  info: {
    icon: Info,
    bgColor: "bg-slate-50",
    borderColor: "border-slate-200",
    iconBg: "bg-slate-100",
    iconColor: "text-slate-600",
    titleColor: "text-slate-800",
  },
};

const severityBadge = {
  critical: "bg-red-100 text-red-700 border-red-200",
  warning: "bg-amber-100 text-amber-700 border-amber-200",
  info: "bg-blue-100 text-blue-700 border-blue-200",
};

export function AlertsPanel({
  alerts,
  title = "Active Alerts",
  maxItems = 5,
  showViewAll = true,
  viewAllLink = "/dashboard/alerts",
  onDismiss,
  className,
}: AlertsPanelProps) {
  const displayedAlerts = alerts.slice(0, maxItems);
  const hasMore = alerts.length > maxItems;

  if (alerts.length === 0) {
    return (
      <div className={cn("rounded-xl border border-slate-200 bg-white p-6 shadow-sm", className)}>
        <div className="flex items-center gap-2 mb-4">
          <div className="h-8 w-1 rounded-full bg-linear-to-b from-emerald-500 to-emerald-600" />
          <Bell className="h-5 w-5 text-emerald-600" />
          <h3 className="text-lg font-semibold text-slate-900">{title}</h3>
        </div>
        <div className="flex flex-col items-center justify-center py-8 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 mb-3">
            <Bell className="h-6 w-6 text-emerald-600" />
          </div>
          <p className="text-sm font-medium text-slate-900">All clear!</p>
          <p className="text-sm text-slate-500">No active alerts at this time</p>
        </div>
      </div>
    );
  }

  return (
    <div className={cn("rounded-xl border border-slate-200 bg-white p-6 shadow-sm hover:shadow-md transition-shadow", className)}>
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <div className="h-8 w-1 rounded-full bg-linear-to-b from-red-500 to-orange-500" />
          <AlertTriangle className="h-5 w-5 text-red-600" />
          <h3 className="text-lg font-semibold text-slate-900">{title}</h3>
          <span className="ml-2 rounded-full bg-red-100 px-2 py-0.5 text-xs font-medium text-red-700">
            {alerts.length}
          </span>
        </div>
        {showViewAll && hasMore && (
          <Link
            href={viewAllLink}
            className="text-sm font-medium text-blue-600 hover:text-blue-700 flex items-center gap-1"
          >
            View all
            <ChevronRight className="h-4 w-4" />
          </Link>
        )}
      </div>

      <div className="space-y-3">
        {displayedAlerts.map((alert) => {
          const config = alertConfig[alert.type];
          const Icon = config.icon;

          return (
            <div
              key={alert.id}
              className={cn(
                "relative rounded-lg border p-4 transition-all",
                config.bgColor,
                config.borderColor
              )}
            >
              <div className="flex gap-3">
                <div className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-lg", config.iconBg)}>
                  <Icon className={cn("h-5 w-5", config.iconColor)} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <h4 className={cn("font-semibold", config.titleColor)}>{alert.title}</h4>
                        <span className={cn("rounded-full border px-2 py-0.5 text-xs font-medium", severityBadge[alert.severity])}>
                          {alert.severity}
                        </span>
                      </div>
                      <p className="mt-1 text-sm text-slate-600">{alert.message}</p>
                      
                      {alert.data && (
                        <div className="mt-2 flex flex-wrap gap-2 text-xs">
                          {alert.data.plateNumber && (
                            <span className="inline-flex items-center gap-1 rounded bg-white/50 px-2 py-1">
                              <Truck className="h-3 w-3" />
                              {alert.data.plateNumber}
                            </span>
                          )}
                          {alert.data.driverName && (
                            <span className="rounded bg-white/50 px-2 py-1">
                              {alert.data.driverName}
                            </span>
                          )}
                          {alert.data.amount !== undefined && (
                            <span className="rounded bg-white/50 px-2 py-1 font-medium">
                              {CURRENCY_SYMBOL}{alert.data.amount.toLocaleString()}
                            </span>
                          )}
                          {alert.data.hours !== undefined && (
                            <span className="rounded bg-white/50 px-2 py-1">
                              {alert.data.hours}h overdue
                            </span>
                          )}
                        </div>
                      )}
                    </div>

                    {onDismiss && (
                      <button
                        onClick={() => onDismiss(alert.id)}
                        className="shrink-0 rounded p-1 hover:bg-white/50 transition-colors"
                      >
                        <X className="h-4 w-4 text-slate-500" />
                      </button>
                    )}
                  </div>

                  {alert.link && (
                    <Link
                      href={alert.link}
                      className="mt-2 inline-flex items-center gap-1 text-sm font-medium text-blue-600 hover:text-blue-700"
                    >
                      {alert.linkText || "View details"}
                      <ChevronRight className="h-4 w-4" />
                    </Link>
                  )}

                  {alert.timestamp && (
                    <p className="mt-2 text-xs text-slate-500">
                      {new Date(alert.timestamp).toLocaleString()}
                    </p>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {hasMore && (
        <p className="mt-4 text-center text-sm text-slate-500">
          +{alerts.length - maxItems} more alerts
        </p>
      )}
    </div>
  );
}

// Compact inline alert for showing in tables or cards
interface InlineAlertProps {
  type: Alert["type"];
  message: string;
  className?: string;
}

export function InlineAlert({ type, message, className }: InlineAlertProps) {
  const config = alertConfig[type];
  const Icon = config.icon;

  return (
    <div
      className={cn(
        "inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-sm",
        config.bgColor,
        config.borderColor,
        className
      )}
    >
      <Icon className={cn("h-4 w-4", config.iconColor)} />
      <span className={config.titleColor}>{message}</span>
    </div>
  );
}

// Alert badge for table rows
interface AlertBadgeProps {
  count: number;
  severity?: "critical" | "warning" | "info";
}

export function AlertBadge({ count, severity = "warning" }: AlertBadgeProps) {
  if (count === 0) return null;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium",
        severityBadge[severity]
      )}
    >
      <AlertTriangle className="h-3 w-3" />
      {count}
    </span>
  );
}
