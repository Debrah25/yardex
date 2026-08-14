"use server";

import { db } from "@/lib/db";
import { requireAuth, getBranchFilter } from "@/lib/rbac";

interface DateRange {
  from: Date;
  to: Date;
}

export async function getRevenueReport(range?: DateRange) {
  const { user } = await requireAuth();
  const branchFilter = getBranchFilter(user);

  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);

  const from = range?.from || startOfMonth;
  const to = range?.to || endOfMonth;

  const where = {
    ...(branchFilter.branchId ? { branchId: branchFilter.branchId } : {}),
    status: "COMPLETED" as const,
    paidAt: { gte: from, lte: to },
  };

  // Build daily revenue query - use separate queries for branch-filtered vs all
  const dailyRevenueQuery = branchFilter.branchId
    ? db.$queryRaw<Array<{ date: Date; total: number; count: bigint }>>`
        SELECT 
          DATE("paidAt") as date,
          SUM(amount) as total,
          COUNT(*) as count
        FROM "payment"
        WHERE status = 'COMPLETED'
          AND "paidAt" >= ${from}
          AND "paidAt" <= ${to}
          AND "branchId" = ${branchFilter.branchId}
        GROUP BY DATE("paidAt")
        ORDER BY date ASC
      `
    : db.$queryRaw<Array<{ date: Date; total: number; count: bigint }>>`
        SELECT 
          DATE("paidAt") as date,
          SUM(amount) as total,
          COUNT(*) as count
        FROM "payment"
        WHERE status = 'COMPLETED'
          AND "paidAt" >= ${from}
          AND "paidAt" <= ${to}
        GROUP BY DATE("paidAt")
        ORDER BY date ASC
      `;

  const [totalRevenue, byMethod, byBranch, dailyRevenue] = await Promise.all([
    db.payment.aggregate({
      where,
      _sum: { amount: true },
      _count: true,
    }),
    db.payment.groupBy({
      by: ["method"],
      where,
      _sum: { amount: true },
      _count: true,
    }),
    db.payment.groupBy({
      by: ["branchId"],
      where,
      _sum: { amount: true },
      _count: true,
    }),
    dailyRevenueQuery,
  ]);

  // Get branch names
  const branchIds = byBranch.map((b) => b.branchId);
  const branches = await db.branch.findMany({
    where: { id: { in: branchIds } },
    select: { id: true, name: true },
  });
  const branchMap = new Map(branches.map((b) => [b.id, b.name]));

  return {
    summary: {
      totalRevenue: totalRevenue._sum.amount || 0,
      transactionCount: totalRevenue._count,
      averageTransaction: totalRevenue._count > 0 
        ? (totalRevenue._sum.amount || 0) / totalRevenue._count 
        : 0,
    },
    byMethod: byMethod.map((m) => ({
      method: m.method,
      total: m._sum.amount || 0,
      count: m._count,
    })),
    byBranch: byBranch.map((b) => ({
      branchId: b.branchId,
      branchName: branchMap.get(b.branchId) || "Unknown",
      total: b._sum.amount || 0,
      count: b._count,
    })),
    dailyRevenue: dailyRevenue.map((d) => ({
      date: d.date,
      total: Number(d.total),
      count: Number(d.count),
    })),
  };
}

export async function getOccupancyReport(range?: DateRange) {
  const { user } = await requireAuth();
  const branchFilter = getBranchFilter(user);

  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  const where = branchFilter.branchId ? { branchId: branchFilter.branchId } : {};

  const [parkingStats, lodgingStats, branches] = await Promise.all([
    db.truckEntry.groupBy({
      by: ["status"],
      where: {
        ...where,
        entryTime: { gte: range?.from || startOfMonth },
      },
      _count: true,
    }),
    db.lodging.groupBy({
      by: ["status"],
      where: {
        ...where,
        checkIn: { gte: range?.from || startOfMonth },
      },
      _count: true,
    }),
    db.branch.findMany({
      where: { isActive: true, ...where },
      select: {
        id: true,
        name: true,
        parkingCapacity: true,
        lodgingCapacity: true,
        _count: {
          select: {
            truckEntries: { where: { status: { in: ["ACTIVE", "OVERSTAYED"] } } },
            rooms: { where: { status: "OCCUPIED" } },
          },
        },
      },
    }),
  ]);

  return {
    parking: {
      byStatus: parkingStats.map((s) => ({ status: s.status, count: s._count })),
    },
    lodging: {
      byStatus: lodgingStats.map((s) => ({ status: s.status, count: s._count })),
    },
    branchOccupancy: branches.map((b) => ({
      branchId: b.id,
      branchName: b.name,
      parkingOccupancy: {
        current: b._count.truckEntries,
        capacity: b.parkingCapacity,
        percentage: Math.round((b._count.truckEntries / b.parkingCapacity) * 100),
      },
      lodgingOccupancy: {
        current: b._count.rooms,
        capacity: b.lodgingCapacity,
        percentage: b.lodgingCapacity > 0 
          ? Math.round((b._count.rooms / b.lodgingCapacity) * 100)
          : 0,
      },
    })),
  };
}

export async function getActivityReport() {
  const { user } = await requireAuth();
  const branchFilter = getBranchFilter(user);

  const now = new Date();
  const last7Days = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

  const where = branchFilter.branchId ? { branchId: branchFilter.branchId } : {};

  const [recentBookings, recentEntries, recentPayments] = await Promise.all([
    db.booking.count({
      where: { ...where, createdAt: { gte: last7Days } },
    }),
    db.truckEntry.count({
      where: { ...where, entryTime: { gte: last7Days } },
    }),
    db.payment.count({
      where: { ...where, createdAt: { gte: last7Days }, status: "COMPLETED" },
    }),
  ]);

  return {
    last7Days: {
      bookings: recentBookings,
      entries: recentEntries,
      payments: recentPayments,
    },
  };
}
