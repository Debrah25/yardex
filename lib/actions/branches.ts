"use server";

/**
 * Branch Server Actions
 * Handles branch management operations
 */

import { db } from "@/lib/db";
import { requireAuth, requireSuperAdmin, requireBranchManager, getBranchFilter } from "@/lib/rbac";
import { createAuditLog } from "@/lib/services/audit";
import { revalidatePath } from "next/cache";
import type { ActionResult, BranchWithStats } from "@/lib/types";

interface CreateBranchInput {
  name: string;
  location: string;
  address?: string;
  phone?: string;
  email?: string;
  parkingCapacity?: number;
  lodgingCapacity?: number;
  parkingRate?: number;
  parkingRateType?: "PER_HOUR" | "PER_DAY";
  lodgingRate?: number;
  notificationChannel?: "WHATSAPP" | "SMS" | "EMAIL" | "BOTH";
}

/**
 * Create a new branch (Super Admin only)
 */
export async function createBranch(input: CreateBranchInput): Promise<ActionResult<{ id: string }>> {
  try {
    const { user } = await requireSuperAdmin();

    const branch = await db.branch.create({
      data: {
        name: input.name,
        location: input.location,
        address: input.address,
        phone: input.phone,
        email: input.email,
        parkingCapacity: input.parkingCapacity || 50,
        lodgingCapacity: input.lodgingCapacity || 20,
        parkingRate: input.parkingRate || 20,
        parkingRateType: input.parkingRateType || "PER_HOUR",
        lodgingRate: input.lodgingRate || 50,
        notificationChannel: input.notificationChannel || "WHATSAPP",
      },
    });

    await createAuditLog({
      action: "CREATE",
      entityType: "Branch",
      entityId: branch.id,
      userId: user.id,
      newData: { name: branch.name, location: branch.location },
    });

    revalidatePath("/dashboard/branches");

    return {
      success: true,
      data: { id: branch.id },
      message: "Branch created successfully",
    };
  } catch (error) {
    console.error("[Branches] Create error:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to create branch",
    };
  }
}

/**
 * Update branch details
 */
export async function updateBranch(
  id: string,
  input: Partial<CreateBranchInput>
): Promise<ActionResult> {
  try {
    const { user } = await requireBranchManager();

    // Branch managers can only update their own branch
    if (user.role === "BRANCH_MANAGER" && user.branchId !== id) {
      return { success: false, error: "Unauthorized" };
    }

    const oldBranch = await db.branch.findUnique({ where: { id } });
    if (!oldBranch) {
      return { success: false, error: "Branch not found" };
    }

    const branch = await db.branch.update({
      where: { id },
      data: input,
    });

    await createAuditLog({
      action: "UPDATE",
      entityType: "Branch",
      entityId: id,
      userId: user.id,
      branchId: id,
      oldData: oldBranch as unknown as Record<string, unknown>,
      newData: input as unknown as Record<string, unknown>,
    });

    revalidatePath("/dashboard/branches");

    return { success: true, message: "Branch updated successfully" };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to update branch",
    };
  }
}

/**
 * Get all branches with stats
 */
export async function getBranchesWithStats(): Promise<BranchWithStats[]> {
  const { user } = await requireAuth();
  const branchFilter = getBranchFilter(user);

  const branches = await db.branch.findMany({
    where: {
      isActive: true,
      ...(branchFilter.branchId ? { id: branchFilter.branchId } : {}),
    },
    orderBy: { name: "asc" },
  });

  const branchesWithStats: BranchWithStats[] = await Promise.all(
    branches.map(async (branch) => {
      const [activeTrucks, occupiedRooms, todayPayments, unpaidBookings, overstayed] =
        await Promise.all([
          db.truckEntry.count({
            where: { branchId: branch.id, status: { in: ["ACTIVE", "OVERSTAYED"] } },
          }),
          db.room.count({
            where: { branchId: branch.id, status: "OCCUPIED" },
          }),
          db.payment.aggregate({
            where: {
              branchId: branch.id,
              status: "COMPLETED",
              paidAt: { gte: new Date(new Date().setHours(0, 0, 0, 0)) },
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
          activeTrucks,
          availableParking: branch.parkingCapacity - activeTrucks,
          occupiedRooms,
          availableRooms: branch.lodgingCapacity - occupiedRooms,
          todayRevenue: todayPayments._sum.amount || 0,
          unpaidBalance: unpaidBookings._sum.balanceDue || 0,
          overstayedTrucks: overstayed,
        },
      };
    })
  );

  return branchesWithStats;
}

/**
 * Get branch by ID
 */
export async function getBranchById(id: string): Promise<ActionResult<{
  id: string;
  name: string;
  location: string;
  address: string | null;
  phone: string | null;
  email: string | null;
  parkingCapacity: number;
  lodgingCapacity: number;
  parkingRate: number;
  parkingRateType: "PER_HOUR" | "PER_DAY";
  lodgingRate: number;
  overstayMultiplier: number;
  notificationChannel: "WHATSAPP" | "SMS" | "EMAIL";
}>> {
  try {
    const { user } = await requireAuth();

    if (user.role !== "SUPER_ADMIN" && user.branchId !== id) {
      return { success: false, error: "Unauthorized" };
    }

    const branch = await db.branch.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        location: true,
        address: true,
        phone: true,
        email: true,
        parkingCapacity: true,
        lodgingCapacity: true,
        parkingRate: true,
        parkingRateType: true,
        lodgingRate: true,
        overstayMultiplier: true,
        notificationChannel: true,
      },
    });

    if (!branch) {
      return { success: false, error: "Branch not found" };
    }

    return { success: true, data: branch as any };
  } catch {
    return { success: false, error: "Failed to fetch branch" };
  }
}

/**
 * Get available rooms for a branch
 */
export async function getAvailableRooms(branchId: string): Promise<{
  id: string;
  roomNumber: string;
  floor: number;
  capacity: number;
  rate: number;
  amenities: string[];
}[]> {
  const rooms = await db.room.findMany({
    where: {
      branchId,
      status: "AVAILABLE",
    },
    select: {
      id: true,
      roomNumber: true,
      floor: true,
      capacity: true,
      rate: true,
      amenities: true,
    },
    orderBy: [{ floor: "asc" }, { roomNumber: "asc" }],
  });

  return rooms;
}

/**
 * Get branch list for selection (public)
 */
export async function getActiveBranches(): Promise<{
  id: string;
  name: string;
  location: string;
  parkingRate: number;
  parkingRateType: string;
  lodgingRate: number;
}[]> {
  const branches = await db.branch.findMany({
    where: { isActive: true },
    select: {
      id: true,
      name: true,
      location: true,
      parkingRate: true,
      parkingRateType: true,
      lodgingRate: true,
    },
    orderBy: { name: "asc" },
  });

  return branches;
}

/**
 * Get all branches with full details for settings page (Super Admin only)
 */
export async function getAllBranchesForSettings() {
  await requireSuperAdmin();

  const branches = await db.branch.findMany({
    where: { isActive: true },
    select: {
      id: true,
      name: true,
      location: true,
      address: true,
      phone: true,
      email: true,
      parkingCapacity: true,
      lodgingCapacity: true,
      parkingRate: true,
      parkingRateType: true,
      lodgingRate: true,
      overstayMultiplier: true,
      notificationChannel: true,
    },
    orderBy: { name: "asc" },
  });

  return branches;
}
