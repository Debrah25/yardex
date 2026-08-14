"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  FileText,
  User,
  Clock,
  Filter,
  ChevronLeft,
  ChevronRight,
  LogIn,
  LogOut,
  Plus,
  Pencil,
  Trash2,
  DollarSign,
  Truck,
  Calendar,
} from "lucide-react";

interface AuditLog {
  id: string;
  action: string;
  entityType: string;
  entityId: string | null;
  oldData: Record<string, unknown> | null;
  newData: Record<string, unknown> | null;
  ipAddress: string | null;
  createdAt: Date | string;
  user: { id: string; name: string; email: string } | null;
  branch: { id: string; name: string } | null;
}

interface AuditStats {
  total: number;
  last24Hours: number;
  last7Days: number;
  byAction: Array<{ action: string; count: number }>;
}

interface AuditLogsPageProps {
  logs: AuditLog[];
  stats: AuditStats;
  pagination: {
    page: number;
    totalPages: number;
    total: number;
    hasMore: boolean;
  };
}

const actionIcons: Record<string, React.ReactNode> = {
  CREATE: <Plus className="h-4 w-4 text-emerald-500" />,
  UPDATE: <Pencil className="h-4 w-4 text-blue-500" />,
  DELETE: <Trash2 className="h-4 w-4 text-red-500" />,
  LOGIN: <LogIn className="h-4 w-4 text-purple-500" />,
  LOGOUT: <LogOut className="h-4 w-4 text-slate-500" />,
  ENTRY: <Truck className="h-4 w-4 text-amber-500" />,
  EXIT: <Truck className="h-4 w-4 text-slate-500" />,
  PAYMENT: <DollarSign className="h-4 w-4 text-emerald-500" />,
  BOOKING: <Calendar className="h-4 w-4 text-blue-500" />,
};

const actionColors: Record<string, string> = {
  CREATE: "bg-emerald-100 text-emerald-700",
  UPDATE: "bg-blue-100 text-blue-700",
  DELETE: "bg-red-100 text-red-700",
  LOGIN: "bg-purple-100 text-purple-700",
  LOGOUT: "bg-slate-100 text-slate-700",
  ENTRY: "bg-amber-100 text-amber-700",
  EXIT: "bg-slate-100 text-slate-700",
  PAYMENT: "bg-emerald-100 text-emerald-700",
  BOOKING: "bg-blue-100 text-blue-700",
};

export function AuditLogsPage({ logs, stats, pagination }: AuditLogsPageProps) {
  const router = useRouter();
  const [selectedAction, setSelectedAction] = React.useState<string>("");

  const handleFilterChange = (action: string) => {
    setSelectedAction(action);
    const params = new URLSearchParams(window.location.search);
    if (action && action !== "all") {
      params.set("action", action);
    } else {
      params.delete("action");
    }
    params.delete("page");
    router.push(`/dashboard/audit-logs?${params.toString()}`);
  };

  const formatDate = (date: Date | string) => {
    return new Date(date).toLocaleString();
  };

  const formatChanges = (oldData: Record<string, unknown> | null, newData: Record<string, unknown> | null) => {
    if (!oldData && !newData) return null;
    
    const changes: string[] = [];
    if (newData) {
      Object.keys(newData).slice(0, 3).forEach((key) => {
        changes.push(`${key}: ${JSON.stringify(newData[key])}`);
      });
    }
    return changes.join(", ");
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Audit Logs</h1>
        <p className="text-slate-500">Track all system activities and changes</p>
      </div>

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-100">
              <FileText className="h-5 w-5 text-blue-600" />
            </div>
            <div>
              <p className="text-sm text-slate-500">Total Logs</p>
              <p className="text-2xl font-bold text-slate-900">{stats.total.toLocaleString()}</p>
            </div>
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-100">
              <Clock className="h-5 w-5 text-emerald-600" />
            </div>
            <div>
              <p className="text-sm text-slate-500">Last 24 Hours</p>
              <p className="text-2xl font-bold text-emerald-600">{stats.last24Hours}</p>
            </div>
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-purple-100">
              <Calendar className="h-5 w-5 text-purple-600" />
            </div>
            <div>
              <p className="text-sm text-slate-500">Last 7 Days</p>
              <p className="text-2xl font-bold text-purple-600">{stats.last7Days}</p>
            </div>
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-sm text-slate-500">Top Actions</p>
          <div className="mt-2 flex flex-wrap gap-1">
            {stats.byAction.slice(0, 3).map((item) => (
              <span
                key={item.action}
                className={`rounded-full px-2 py-0.5 text-xs font-medium ${actionColors[item.action] || "bg-slate-100 text-slate-700"}`}
              >
                {item.action} ({item.count})
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2">
          <Filter className="h-4 w-4 text-slate-400" />
          <span className="text-sm text-slate-600">Filter by:</span>
        </div>
        <Select value={selectedAction} onValueChange={handleFilterChange}>
          <SelectTrigger className="w-40">
            <SelectValue placeholder="All Actions" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Actions</SelectItem>
            <SelectItem value="CREATE">Create</SelectItem>
            <SelectItem value="UPDATE">Update</SelectItem>
            <SelectItem value="DELETE">Delete</SelectItem>
            <SelectItem value="LOGIN">Login</SelectItem>
            <SelectItem value="LOGOUT">Logout</SelectItem>
            <SelectItem value="ENTRY">Entry</SelectItem>
            <SelectItem value="EXIT">Exit</SelectItem>
            <SelectItem value="PAYMENT">Payment</SelectItem>
            <SelectItem value="BOOKING">Booking</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Logs Timeline */}
      <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="divide-y divide-slate-100">
          {logs.map((log) => (
            <div key={log.id} className="flex gap-4 p-4 hover:bg-slate-50">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-100">
                {actionIcons[log.action] || <FileText className="h-4 w-4 text-slate-400" />}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${actionColors[log.action] || "bg-slate-100 text-slate-700"}`}>
                        {log.action}
                      </span>
                      <span className="text-sm font-medium text-slate-900">
                        {log.entityType}
                      </span>
                      {log.entityId && (
                        <span className="font-mono text-xs text-slate-400">
                          #{log.entityId.slice(0, 8)}
                        </span>
                      )}
                    </div>
                    {(log.oldData || log.newData) && (
                      <p className="mt-1 text-sm text-slate-500 truncate max-w-md">
                        {formatChanges(log.oldData, log.newData)}
                      </p>
                    )}
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-xs text-slate-400">{formatDate(log.createdAt)}</p>
                    {log.branch && (
                      <p className="text-xs text-slate-500">{log.branch.name}</p>
                    )}
                  </div>
                </div>
                <div className="mt-2 flex items-center gap-4 text-xs text-slate-500">
                  {log.user ? (
                    <div className="flex items-center gap-1">
                      <User className="h-3 w-3" />
                      {log.user.name} ({log.user.email})
                    </div>
                  ) : (
                    <span className="text-slate-400">System</span>
                  )}
                  {log.ipAddress && (
                    <span className="font-mono">{log.ipAddress}</span>
                  )}
                </div>
              </div>
            </div>
          ))}
          {logs.length === 0 && (
            <div className="py-12 text-center text-slate-500">
              No audit logs found
            </div>
          )}
        </div>

        {/* Pagination */}
        {pagination.totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-slate-100 px-4 py-3">
            <p className="text-sm text-slate-500">
              Page {pagination.page} of {pagination.totalPages}
            </p>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={pagination.page <= 1}
                onClick={() => {
                  const params = new URLSearchParams(window.location.search);
                  params.set("page", String(pagination.page - 1));
                  router.push(`/dashboard/audit-logs?${params.toString()}`);
                }}
              >
                <ChevronLeft className="mr-1 h-4 w-4" />
                Previous
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={!pagination.hasMore}
                onClick={() => {
                  const params = new URLSearchParams(window.location.search);
                  params.set("page", String(pagination.page + 1));
                  router.push(`/dashboard/audit-logs?${params.toString()}`);
                }}
              >
                Next
                <ChevronRight className="ml-1 h-4 w-4" />
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
