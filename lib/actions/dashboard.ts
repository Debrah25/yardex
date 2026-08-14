"use server";

/**
 * Dashboard Server Actions
 * Provides data for admin and branch dashboards
 */

import { db } from "@/lib/db";
import { requireAuth, requireSuperAdmin, getBranchFilter } from "@/lib/rbac";
import type { SuperAdminDashboard, BranchDashboard, BranchWithStats } from "@/lib/types";

interface BranchRecord {
  id: string;
  name: string;
  location: string;
  parkingCapacity: number;
  lodgingCapacity: number;
}

/**
 * Get Super Admin Dashboard data
 */
export async function getSuperAdminDashboard(): Promise<SuperAdminDashboard> {
  await requireSuperAdmin();

  const now = new Date();
  const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  const [
    totalBranches,
    activeBranches,
    totalRevenue,
    todayRevenue,
    totalTrucks,
    activeTrucks,
    overstayedTrucks,
    totalBookings,
    pendingPayments,
    branches,
  ] = await Promise.all([
    db.branch.count(),
    db.branch.count({ where: { isActive: true } }),
    db.payment.aggregate({
      where: { status: "COMPLETED" },
      _sum: { amount: true },
    }),
    db.payment.aggregate({
      where: { status: "COMPLETED", paidAt: { gte: startOfDay } },
      _sum: { amount: true },
    }),
    db.truckEntry.count(),
    db.truckEntry.count({ where: { status: { in: ["ACTIVE", "OVERSTAYED"] } } }),
    db.truckEntry.count({ where: { status: "OVERSTAYED" } }),
    db.booking.count({ where: { createdAt: { gte: startOfMonth } } }),
    db.payment.aggregate({
      where: { status: "PENDING" },
      _sum: { amount: true },
    }),
    db.branch.findMany({
      where: { isActive: true },
      orderBy: { name: "asc" },
    }),
  ]);

  // Get stats for each branch
  const branchComparison: BranchWithStats[] = await Promise.all(
    branches.map(async (branch: BranchRecord) => {
      const [active, rooms, revenue, unpaid, overstay] = await Promise.all([
        db.truckEntry.count({
          where: { branchId: branch.id, status: { in: ["ACTIVE", "OVERSTAYED"] } },
        }),
        db.room.count({ where: { branchId: branch.id, status: "OCCUPIED" } }),
        db.payment.aggregate({
          where: {
            branchId: branch.id,
            status: "COMPLETED",
            paidAt: { gte: startOfDay },
          },
          _sum: { amount: true },
        }),
        db.booking.aggregate({
          where: {
            branchId: branch.id,
            status: { in: ["PENDING", "CONFIRMED", "ACTIVE"] },
            balanceDue: { gt: 0 },
          },
          _sum: { balanceDue: true },
        }),
        db.truckEntry.count({
          where: { branchId: branch.id, status: "OVERSTAYED" },
        }),
      ]);

      return {
        id: branch.id,
        name: branch.name,
        location: branch.location,
        parkingCapacity: branch.parkingCapacity,
        lodgingCapacity: branch.lodgingCapacity,
        stats: {
          activeTrucks: active,
          availableParking: branch.parkingCapacity - active,
          occupiedRooms: rooms,
          availableRooms: branch.lodgingCapacity - rooms,
          todayRevenue: revenue._sum.amount || 0,
          unpaidBalance: unpaid._sum.balanceDue || 0,
          overstayedTrucks: overstay,
        },
      };
    })
  );

  return {
    totalBranches,
    activeBranches,
    totalRevenue: totalRevenue._sum.amount || 0,
    todayRevenue: todayRevenue._sum.amount || 0,
    totalTrucks,
    activeTrucks,
    overstayedTrucks,
    totalBookings,
    pendingPayments: pendingPayments._sum.amount || 0,
    branchComparison,
  };
}

/**
 * Get Branch Dashboard data
 */
export async function getBranchDashboard(branchId?: string): Promise<BranchDashboard | null> {
  const { user } = await requireAuth();

  const targetBranchId = branchId || user.branchId;
  if (!targetBranchId) {
    return null;
  }

  if (user.role !== "SUPER_ADMIN" && user.branchId !== targetBranchId) {
    return null;
  }

  const branch = await db.branch.findUnique({
    where: { id: targetBranchId },
  });

  if (!branch) {
    return null;
  }

  const now = new Date();
  const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfWeek = new Date(startOfDay);
  startOfWeek.setDate(startOfWeek.getDate() - startOfWeek.getDay());
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  const [
    activeTrucks,
    occupiedRooms,
    todayRevenue,
    weekRevenue,
    monthRevenue,
    unpaidBookings,
    overstayed,
    recentEntries,
    recentBookings,
  ] = await Promise.all([
    db.truckEntry.count({
      where: { branchId: targetBranchId, status: { in: ["ACTIVE", "OVERSTAYED"] } },
    }),
    db.room.count({
      where: { branchId: targetBranchId, status: "OCCUPIED" },
    }),
    db.payment.aggregate({
      where: {
        branchId: targetBranchId,
        status: "COMPLETED",
        paidAt: { gte: startOfDay },
      },
      _sum: { amount: true },
    }),
    db.payment.aggregate({
      where: {
        branchId: targetBranchId,
        status: "COMPLETED",
        paidAt: { gte: startOfWeek },
      },
      _sum: { amount: true },
    }),
    db.payment.aggregate({
      where: {
        branchId: targetBranchId,
        status: "COMPLETED",
        paidAt: { gte: startOfMonth },
      },
      _sum: { amount: true },
    }),
    db.booking.aggregate({
      where: {
        branchId: targetBranchId,
        status: { in: ["PENDING", "CONFIRMED", "ACTIVE"] },
        balanceDue: { gt: 0 },
      },
      _sum: { balanceDue: true },
    }),
    db.truckEntry.count({
      where: { branchId: targetBranchId, status: "OVERSTAYED" },
    }),
    db.truckEntry.findMany({
      where: { branchId: targetBranchId },
      include: { branch: { select: { id: true, name: true } } },
      orderBy: { entryTime: "desc" },
      take: 10,
    }),
    db.booking.findMany({
      where: { branchId: targetBranchId },
      include: {
        branch: { select: { id: true, name: true, location: true } },
        room: { select: { id: true, roomNumber: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 10,
    }),
  ]);

  return {
    branchId: targetBranchId,
    branchName: branch.name,
    activeTrucks,
    parkingOccupancy: Math.round((activeTrucks / branch.parkingCapacity) * 100),
    lodgingOccupancy: Math.round((occupiedRooms / branch.lodgingCapacity) * 100),
    todayRevenue: todayRevenue._sum.amount || 0,
    weekRevenue: weekRevenue._sum.amount || 0,
    monthRevenue: monthRevenue._sum.amount || 0,
    unpaidBalance: unpaidBookings._sum.balanceDue || 0,
    overstayedCount: overstayed,
    recentEntries: recentEntries as unknown as BranchDashboard["recentEntries"],
    recentBookings: recentBookings as unknown as BranchDashboard["recentBookings"],
  };
}

/**
 * Get quick stats for header/sidebar
 */
export async function getQuickStats(): Promise<{
  activeTrucks: number;
  pendingBookings: number;
  todayRevenue: number;
  overstayed: number;
}> {
  const { user } = await requireAuth();
  const branchFilter = getBranchFilter(user);

  const now = new Date();
  const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  const [activeTrucks, pendingBookings, todayRevenue, overstayed] = await Promise.all([
    db.truckEntry.count({
      where: { ...branchFilter, status: { in: ["ACTIVE", "OVERSTAYED"] } },
    }),
    db.booking.count({
      where: { ...branchFilter, status: "PENDING" },
    }),
    db.payment.aggregate({
      where: { ...branchFilter, status: "COMPLETED", paidAt: { gte: startOfDay } },
      _sum: { amount: true },
    }),
    db.truckEntry.count({
      where: { ...branchFilter, status: "OVERSTAYED" },
    }),
  ]);

  return {
    activeTrucks,
    pendingBookings,
    todayRevenue: todayRevenue._sum.amount || 0,
    overstayed,
  };
}
