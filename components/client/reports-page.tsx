"use client";

import * as React from "react";
import { 
  TrendingUp, 
  Coins, 
  CreditCard, 
  Banknote,
  Building2,
  Truck,
  BedDouble,
  Calendar,
  ArrowUpRight,
  BarChart3,
} from "lucide-react";
import { CURRENCY_SYMBOL, PAYMENT_METHOD_LABELS } from "@/lib/constants";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";

interface RevenueData {
  summary: {
    totalRevenue: number;
    transactionCount: number;
    averageTransaction: number;
  };
  byMethod: Array<{
    method: string;
    total: number;
    count: number;
  }>;
  byBranch: Array<{
    branchId: string;
    branchName: string;
    total: number;
    count: number;
  }>;
  dailyRevenue: Array<{
    date: Date;
    total: number;
    count: number;
  }>;
}

interface OccupancyData {
  branchOccupancy: Array<{
    branchId: string;
    branchName: string;
    parkingOccupancy: {
      current: number;
      capacity: number;
      percentage: number;
    };
    lodgingOccupancy: {
      current: number;
      capacity: number;
      percentage: number;
    };
  }>;
}

interface ActivityData {
  last7Days: {
    bookings: number;
    entries: number;
    payments: number;
  };
}

interface ReportsPageProps {
  revenue: RevenueData;
  occupancy: OccupancyData;
  activity: ActivityData;
}

const CHART_COLORS = ["#3b82f6", "#10b981", "#8b5cf6", "#f59e0b", "#ef4444", "#06b6d4"];

export function ReportsPage({ revenue, occupancy, activity }: ReportsPageProps) {
  const methodIcons: Record<string, React.ReactNode> = {
    MOMO_MTN: <Banknote className="h-4 w-4 text-amber-600" />,
    MOMO_VODAFONE: <Banknote className="h-4 w-4 text-red-600" />,
    MOMO_AIRTELTIGO: <Banknote className="h-4 w-4 text-blue-600" />,
    CASH: <Coins className="h-4 w-4 text-emerald-600" />,
  };

  const totalByMethod = revenue.byMethod.reduce((sum, m) => sum + m.total, 0);

  // Prepare chart data
  const dailyRevenueData = revenue.dailyRevenue.map((d) => ({
    date: new Date(d.date).toLocaleDateString("en-US", { month: "short", day: "numeric" }),
    revenue: d.total,
    transactions: Number(d.count),
  }));

  const paymentMethodData = revenue.byMethod.map((m) => ({
    name: PAYMENT_METHOD_LABELS[m.method as keyof typeof PAYMENT_METHOD_LABELS] || m.method,
    value: m.total,
  }));

  const branchRevenueData = revenue.byBranch.map((b) => ({
    name: b.branchName,
    revenue: b.total,
    transactions: b.count,
  }));

  return (
    <div className="space-y-6">
      {/* Header with gradient */}
      <div className="rounded-2xl bg-linear-to-r from-purple-600 via-indigo-600 to-purple-700 p-4 sm:p-6 text-white shadow-xl shadow-purple-500/20">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold">Reports & Analytics</h1>
            <p className="mt-1 text-sm sm:text-base text-purple-100">Business insights and performance metrics</p>
          </div>
          <div className="flex items-center gap-2 rounded-lg bg-white/20 backdrop-blur-sm px-3 py-1.5 sm:px-4 sm:py-2 text-xs sm:text-sm font-medium w-fit">
            <BarChart3 className="h-4 w-4" />
            This Month
          </div>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-100">
              <Coins className="h-6 w-6 text-emerald-600" />
            </div>
            <span className="flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-1 text-xs font-medium text-emerald-600">
              <ArrowUpRight className="h-3 w-3" />
              This Month
            </span>
          </div>
          <div className="mt-4">
            <p className="text-sm text-slate-500">Total Revenue</p>
            <p className="text-2xl font-bold text-slate-900">
              {CURRENCY_SYMBOL}{revenue.summary.totalRevenue.toLocaleString()}
            </p>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-100">
              <CreditCard className="h-6 w-6 text-blue-600" />
            </div>
          </div>
          <div className="mt-4">
            <p className="text-sm text-slate-500">Transactions</p>
            <p className="text-2xl font-bold text-slate-900">{revenue.summary.transactionCount}</p>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-purple-100">
              <TrendingUp className="h-6 w-6 text-purple-600" />
            </div>
          </div>
          <div className="mt-4">
            <p className="text-sm text-slate-500">Avg. Transaction</p>
            <p className="text-2xl font-bold text-slate-900">
              {CURRENCY_SYMBOL}{revenue.summary.averageTransaction.toFixed(2)}
            </p>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-amber-100">
              <Calendar className="h-6 w-6 text-amber-600" />
            </div>
          </div>
          <div className="mt-4">
            <p className="text-sm text-slate-500">Last 7 Days Activity</p>
            <div className="flex items-baseline gap-2">
              <p className="text-2xl font-bold text-slate-900">{activity.last7Days.entries}</p>
              <p className="text-sm text-slate-500">entries</p>
            </div>
          </div>
        </div>
      </div>

      {/* Revenue Chart */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm hover:shadow-md transition-shadow">
        <h3 className="mb-1 text-lg font-semibold text-slate-900 flex items-center gap-2">
          <div className="h-8 w-1 rounded-full bg-linear-to-b from-blue-500 to-indigo-600" />
          Daily Revenue Trend
        </h3>
        <p className="text-sm text-slate-500 mb-6">Revenue over the past month</p>
        
        {dailyRevenueData.length > 0 ? (
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={dailyRevenueData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="date" tick={{ fontSize: 12 }} stroke="#64748b" />
                <YAxis tick={{ fontSize: 12 }} stroke="#64748b" tickFormatter={(v) => `${CURRENCY_SYMBOL}${v}`} />
                <Tooltip
                  contentStyle={{ borderRadius: "8px", border: "1px solid #e2e8f0" }}
                  formatter={(value: number) => [`${CURRENCY_SYMBOL}${value.toLocaleString()}`, "Revenue"]}
                />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  stroke="#3b82f6"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#colorRevenue)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <p className="py-16 text-center text-slate-500">No daily revenue data available</p>
        )}
      </div>

      {/* Charts Row */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Payment Method Pie Chart */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm hover:shadow-md transition-shadow">
          <h3 className="mb-1 text-lg font-semibold text-slate-900 flex items-center gap-2">
            <div className="h-8 w-1 rounded-full bg-linear-to-b from-emerald-500 to-teal-600" />
            Payment Methods
          </h3>
          <p className="text-sm text-slate-500 mb-4">Revenue distribution by payment type</p>
          
          {paymentMethodData.length > 0 ? (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={paymentMethodData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={90}
                    paddingAngle={2}
                    dataKey="value"
                    label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                    labelLine={false}
                  >
                    {paymentMethodData.map((_, index) => (
                      <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value: number) => `${CURRENCY_SYMBOL}${value.toLocaleString()}`} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="py-16 text-center text-slate-500">No payment method data</p>
          )}
        </div>

        {/* Branch Revenue Bar Chart */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm hover:shadow-md transition-shadow">
          <h3 className="mb-1 text-lg font-semibold text-slate-900 flex items-center gap-2">
            <div className="h-8 w-1 rounded-full bg-linear-to-b from-purple-500 to-purple-600" />
            Branch Performance
          </h3>
          <p className="text-sm text-slate-500 mb-4">Revenue comparison by branch</p>
          
          {branchRevenueData.length > 0 ? (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={branchRevenueData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} stroke="#64748b" />
                  <YAxis tick={{ fontSize: 12 }} stroke="#64748b" tickFormatter={(v) => `${CURRENCY_SYMBOL}${v}`} />
                  <Tooltip
                    contentStyle={{ borderRadius: "8px", border: "1px solid #e2e8f0" }}
                    formatter={(value: number) => [`${CURRENCY_SYMBOL}${value.toLocaleString()}`, "Revenue"]}
                  />
                  <Bar dataKey="revenue" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="py-16 text-center text-slate-500">No branch data available</p>
          )}
        </div>
      </div>

      {/* Revenue by Payment Method & Branch Details */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Payment Methods Details */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm hover:shadow-md transition-shadow">
          <h3 className="text-lg font-semibold text-slate-900">Payment Method Details</h3>
          <p className="text-sm text-slate-500">This month&apos;s breakdown</p>
          
          <div className="mt-6 space-y-4">
            {revenue.byMethod.map((method) => {
              const percentage = totalByMethod > 0 ? (method.total / totalByMethod) * 100 : 0;
              return (
                <div key={method.method}>
                  <div className="mb-2 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      {methodIcons[method.method]}
                      <span className="text-sm font-medium text-slate-700">
                        {PAYMENT_METHOD_LABELS[method.method as keyof typeof PAYMENT_METHOD_LABELS] || method.method}
                      </span>
                    </div>
                    <div className="text-right">
                      <span className="font-semibold text-slate-900">
                        {CURRENCY_SYMBOL}{method.total.toLocaleString()}
                      </span>
                      <span className="ml-2 text-xs text-slate-500">
                        ({method.count} txns)
                      </span>
                    </div>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-blue-500 transition-all"
                      style={{ width: `${percentage}%` }}
                    />
                  </div>
                </div>
              );
            })}
            {revenue.byMethod.length === 0 && (
              <p className="py-8 text-center text-slate-500">No payment data available</p>
            )}
          </div>
        </div>

        {/* Branch Revenue */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h3 className="text-lg font-semibold text-slate-900">Revenue by Branch</h3>
          <p className="text-sm text-slate-500">This month&apos;s performance</p>
          
          <div className="mt-6 space-y-4">
            {revenue.byBranch.map((branch, index) => {
              const colors = ["bg-blue-500", "bg-emerald-500", "bg-purple-500", "bg-amber-500"];
              const bgColors = ["bg-blue-100", "bg-emerald-100", "bg-purple-100", "bg-amber-100"];
              return (
                <div
                  key={branch.branchId}
                  className="flex items-center justify-between rounded-lg bg-slate-50 p-4"
                >
                  <div className="flex items-center gap-3">
                    <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${bgColors[index % bgColors.length]}`}>
                      <Building2 className="h-5 w-5 text-slate-700" />
                    </div>
                    <div>
                      <p className="font-medium text-slate-900">{branch.branchName}</p>
                      <p className="text-xs text-slate-500">{branch.count} transactions</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-lg font-bold text-slate-900">
                      {CURRENCY_SYMBOL}{branch.total.toLocaleString()}
                    </p>
                  </div>
                </div>
              );
            })}
            {revenue.byBranch.length === 0 && (
              <p className="py-8 text-center text-slate-500">No branch data available</p>
            )}
          </div>
        </div>
      </div>

      {/* Occupancy by Branch */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h3 className="text-lg font-semibold text-slate-900">Branch Occupancy</h3>
        <p className="text-sm text-slate-500">Current capacity utilization</p>
        
        <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {occupancy.branchOccupancy.map((branch) => (
            <div key={branch.branchId} className="rounded-lg border border-slate-100 p-4">
              <h4 className="font-semibold text-slate-900">{branch.branchName}</h4>
              
              <div className="mt-4 space-y-4">
                {/* Parking */}
                <div>
                  <div className="mb-1 flex items-center justify-between text-sm">
                    <div className="flex items-center gap-1 text-slate-600">
                      <Truck className="h-4 w-4" />
                      Parking
                    </div>
                    <span className="font-medium">
                      {branch.parkingOccupancy.current}/{branch.parkingOccupancy.capacity}
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full rounded-full transition-all ${
                        branch.parkingOccupancy.percentage > 80
                          ? "bg-red-500"
                          : branch.parkingOccupancy.percentage > 50
                          ? "bg-amber-500"
                          : "bg-emerald-500"
                      }`}
                      style={{ width: `${Math.min(branch.parkingOccupancy.percentage, 100)}%` }}
                    />
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    {branch.parkingOccupancy.percentage}% occupied
                  </p>
                </div>

                {/* Lodging */}
                <div>
                  <div className="mb-1 flex items-center justify-between text-sm">
                    <div className="flex items-center gap-1 text-slate-600">
                      <BedDouble className="h-4 w-4" />
                      Lodging
                    </div>
                    <span className="font-medium">
                      {branch.lodgingOccupancy.current}/{branch.lodgingOccupancy.capacity}
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full rounded-full transition-all ${
                        branch.lodgingOccupancy.percentage > 80
                          ? "bg-red-500"
                          : branch.lodgingOccupancy.percentage > 50
                          ? "bg-amber-500"
                          : "bg-emerald-500"
                      }`}
                      style={{ width: `${Math.min(branch.lodgingOccupancy.percentage, 100)}%` }}
                    />
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    {branch.lodgingOccupancy.percentage}% occupied
                  </p>
                </div>
              </div>
            </div>
          ))}
          {occupancy.branchOccupancy.length === 0 && (
            <p className="col-span-full py-8 text-center text-slate-500">
              No occupancy data available
            </p>
          )}
        </div>
      </div>

      {/* Activity Summary */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h3 className="text-lg font-semibold text-slate-900">7-Day Activity Summary</h3>
        <p className="text-sm text-slate-500">Recent operations overview</p>
        
        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          <div className="rounded-lg bg-blue-50 p-4 text-center">
            <p className="text-3xl font-bold text-blue-600">{activity.last7Days.bookings}</p>
            <p className="mt-1 text-sm text-blue-700">New Bookings</p>
          </div>
          <div className="rounded-lg bg-emerald-50 p-4 text-center">
            <p className="text-3xl font-bold text-emerald-600">{activity.last7Days.entries}</p>
            <p className="mt-1 text-sm text-emerald-700">Truck Entries</p>
          </div>
          <div className="rounded-lg bg-purple-50 p-4 text-center">
            <p className="text-3xl font-bold text-purple-600">{activity.last7Days.payments}</p>
            <p className="mt-1 text-sm text-purple-700">Payments Received</p>
          </div>
        </div>
      </div>
    </div>
  );
}
