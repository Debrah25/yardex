"use server";

/**
 * Truck Entry/Exit Server Actions
 * Handles all truck movement operations
 */

import { db } from "@/lib/db";
import { requireAuth, validateBranchAccess, getBranchFilter } from "@/lib/rbac";
import { logTruckEntryAction } from "@/lib/services/audit";
import { notifyEntryConfirmation, notifyOverstayAlert } from "@/lib/services/notifications";
import { generateShortTicketId } from "@/lib/utils/id-generator";
import { revalidatePath } from "next/cache";
import type { TruckStatus } from "@/lib/generated/prisma/client";
import type { ActionResult, PaginatedResponse, FilterParams, CreateTruckEntryInput, TruckEntryWithRelations } from "@/lib/types";
import { DEFAULT_PAGE_SIZE } from "@/lib/constants";

/**
 * Create a new truck entry
 */
export async function createTruckEntry(input: CreateTruckEntryInput): Promise<ActionResult<{ id: string; ticketId: string }>> {
  try {
    const { user } = await requireAuth();
    await validateBranchAccess(user, input.branchId);

    // Check yard capacity
    const branch = await db.branch.findUnique({
      where: { id: input.branchId },
      select: { parkingCapacity: true, parkingRate: true, parkingRateType: true, name: true },
    });

    if (!branch) {
      return { success: false, error: "Branch not found" };
    }

    const activeCount = await db.truckEntry.count({
      where: {
        branchId: input.branchId,
        status: { in: ["ACTIVE", "OVERSTAYED"] },
      },
    });

    if (activeCount >= branch.parkingCapacity) {
      return { success: false, error: "Yard is at full capacity" };
    }

    // Find or create driver
    let driver = await db.driver.findFirst({
      where: {
        phone: input.driverPhone,
        branchId: input.branchId,
      },
    });

    if (!driver) {
      driver = await db.driver.create({
        data: {
          branchId: input.branchId,
          name: input.driverName,
          phone: input.driverPhone,
          company: input.company,
        },
      });
    }

    if (driver.isBlacklisted) {
      return {
        success: false,
        error: `Driver is blacklisted: ${driver.blacklistReason || "Contact management"}`,
      };
    }

    // Calculate estimated charge based on rate type
    const durationHours = Math.ceil(
      (input.expectedExit.getTime() - Date.now()) / (1000 * 60 * 60)
    );
    
    let estimatedCharge: number;
    if (branch.parkingRateType === "PER_DAY") {
      const days = Math.ceil(durationHours / 24);
      estimatedCharge = branch.parkingRate * days;
    } else {
      estimatedCharge = branch.parkingRate * durationHours;
    }

    // Generate short ticket ID
    const ticketId = generateShortTicketId();
    
    // Create entry
    const entry = await db.truckEntry.create({
      data: {
        ticketId,
        branchId: input.branchId,
        driverId: driver.id,
        bookingId: input.bookingId,
        plateNumber: input.plateNumber.toUpperCase(),
        driverName: input.driverName,
        driverPhone: input.driverPhone,
        company: input.company,
        purpose: input.purpose,
        parkingSpot: input.parkingSpot,
        expectedExit: input.expectedExit,
        totalCharge: estimatedCharge,
        status: "ACTIVE",
      },
    });

    // Update driver stats
    await db.driver.update({
      where: { id: driver.id },
      data: { totalVisits: { increment: 1 } },
    });

    // If linked to booking, update booking status
    if (input.bookingId) {
      await db.booking.update({
        where: { id: input.bookingId },
        data: {
          status: "ACTIVE",
          actualCheckIn: new Date(),
        },
      });
    }

    // Log action
    await logTruckEntryAction("ENTRY", entry.id, user.id, input.branchId, {
      new: {
        ticketId: entry.ticketId,
        plateNumber: entry.plateNumber,
        parkingSpot: entry.parkingSpot,
      },
    });

    // Send notification
    await notifyEntryConfirmation({
      branchId: entry.branchId,
      ticketId: entry.ticketId,
      plateNumber: entry.plateNumber,
      driverPhone: entry.driverPhone,
      branch: { name: branch.name },
      parkingSpot: entry.parkingSpot,
      expectedExit: entry.expectedExit,
    });

    revalidatePath("/dashboard/trucks");

    return {
      success: true,
      data: { id: entry.id, ticketId: entry.ticketId },
      message: "Truck entry recorded successfully",
    };
  } catch (error) {
    console.error("[Trucks] Entry error:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to record entry",
    };
  }
}

/**
 * Process truck exit
 */
export async function processTruckExit(params: { entryId: string; exitNotes?: string }): Promise<ActionResult<{
  ticketId: string;
  totalCharge: number;
  paidAmount: number;
  balanceDue: number;
}>> {
  try {
    const { user } = await requireAuth();
    const { entryId, exitNotes } = params;

    const entry = await db.truckEntry.findUnique({
      where: { id: entryId },
      include: { branch: true },
    });

    if (!entry) {
      return { success: false, error: "Entry not found" };
    }

    await validateBranchAccess(user, entry.branchId);

    if (entry.status === "EXITED") {
      return { success: false, error: "Truck has already exited" };
    }

    // Calculate final charges including overstay
    const now = new Date();
    const duration = Math.ceil((now.getTime() - entry.entryTime.getTime()) / (1000 * 60));
    const overstayMinutes = Math.max(0, now.getTime() - entry.expectedExit.getTime()) / (1000 * 60);
    
    let totalCharge = entry.totalCharge;
    if (overstayMinutes > 30) { // 30 min grace period
      const overstayHours = Math.ceil(overstayMinutes / 60);
      let overstayCharge: number;
      
      if (entry.branch.parkingRateType === "PER_DAY") {
        const overstayDays = Math.ceil(overstayHours / 24);
        overstayCharge = entry.branch.parkingRate * overstayDays * entry.branch.overstayMultiplier;
      } else {
        overstayCharge = entry.branch.parkingRate * overstayHours * entry.branch.overstayMultiplier;
      }
      
      totalCharge += overstayCharge;
    }

    const balanceDue = totalCharge - entry.paidAmount;

    // Block exit if unpaid
    if (balanceDue > 0) {
      return {
        success: false,
        error: `Payment required: GHS ${balanceDue.toFixed(2)} outstanding`,
        data: {
          ticketId: entry.ticketId,
          totalCharge,
          paidAmount: entry.paidAmount,
          balanceDue,
        },
      };
    }

    // Process exit
    await db.truckEntry.update({
      where: { id: entryId },
      data: {
        status: "EXITED",
        exitTime: now,
        duration,
        overstayMinutes: Math.floor(overstayMinutes),
        totalCharge,
        notes: exitNotes || entry.notes,
      },
    });

    // Update linked booking if exists
    if (entry.bookingId) {
      await db.booking.update({
        where: { id: entry.bookingId },
        data: {
          status: "COMPLETED",
          actualCheckOut: now,
          totalCost: totalCharge,
        },
      });
    }

    // Log action
    await logTruckEntryAction("EXIT", entry.id, user.id, entry.branchId, {
      old: { status: entry.status },
      new: { status: "EXITED", duration, totalCharge },
    });

    revalidatePath("/dashboard/trucks");

    return {
      success: true,
      data: {
        ticketId: entry.ticketId,
        totalCharge,
        paidAmount: entry.paidAmount,
        balanceDue: 0,
      },
      message: "Exit processed successfully",
    };
  } catch (error) {
    console.error("[Trucks] Exit error:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to process exit",
    };
  }
}

/**
 * Get truck entries with pagination and filters
 */
export async function getTruckEntries(
  params: FilterParams & { page?: number; limit?: number }
): Promise<PaginatedResponse<TruckEntryWithRelations>> {
  const { user } = await requireAuth();
  const branchFilter = getBranchFilter(user);

  const page = params.page || 1;
  const limit = Math.min(params.limit || DEFAULT_PAGE_SIZE, 100);
  const skip = (page - 1) * limit;

  const where = {
    ...branchFilter,
    ...(params.branchId && { branchId: params.branchId }),
    ...(params.status && { status: params.status as TruckStatus }),
    ...(params.search && {
      OR: [
        { plateNumber: { contains: params.search, mode: "insensitive" as const } },
        { ticketId: { contains: params.search, mode: "insensitive" as const } },
        { driverName: { contains: params.search, mode: "insensitive" as const } },
        { driverPhone: { contains: params.search } },
      ],
    }),
    ...(params.plateNumber && {
      plateNumber: { contains: params.plateNumber, mode: "insensitive" as const },
    }),
    ...(params.driverPhone && {
      driverPhone: { contains: params.driverPhone },
    }),
    ...(params.dateFrom && {
      entryTime: { gte: params.dateFrom },
    }),
    ...(params.dateTo && {
      entryTime: { lte: params.dateTo },
    }),
    deletedAt: null,
  };

  const [entries, total] = await Promise.all([
    db.truckEntry.findMany({
      where,
      include: {
        branch: { select: { id: true, name: true, location: true } },
      },
      orderBy: { entryTime: "desc" },
      skip,
      take: limit,
    }),
    db.truckEntry.count({ where }),
  ]);

  return {
    data: entries as TruckEntryWithRelations[],
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
      hasMore: skip + entries.length < total,
    },
  };
}

/**
 * Get active trucks at a branch
 */
export async function getActiveTrucks(branchId?: string): Promise<TruckEntryWithRelations[]> {
  const { user } = await requireAuth();
  
  const where = {
    status: { in: ["ACTIVE", "OVERSTAYED"] as TruckStatus[] },
    ...(branchId
      ? { branchId }
      : user.role === "SUPER_ADMIN"
        ? {}
        : { branchId: user.branchId || undefined }),
    deletedAt: null,
  };

  const entries = await db.truckEntry.findMany({
    where,
    include: {
      branch: { select: { id: true, name: true, location: true } },
    },
    orderBy: { entryTime: "desc" },
  });

  return entries as TruckEntryWithRelations[];
}

/**
 * Check and flag overstayed trucks
 */
export async function flagOverstayedTrucks(): Promise<{ flagged: number }> {
  const now = new Date();
  const graceTime = new Date(now.getTime() - 30 * 60 * 1000); // 30 min grace

  const overstayed = await db.truckEntry.findMany({
    where: {
      status: "ACTIVE",
      expectedExit: { lt: graceTime },
    },
    include: { branch: true },
  });

  for (const entry of overstayed) {
    const overstayMinutes = Math.floor((now.getTime() - entry.expectedExit.getTime()) / (1000 * 60));
    const overstayHours = Math.ceil(overstayMinutes / 60);
    
    let additionalCharge: number;
    if (entry.branch.parkingRateType === "PER_DAY") {
      const overstayDays = Math.ceil(overstayHours / 24);
      additionalCharge = entry.branch.parkingRate * overstayDays * entry.branch.overstayMultiplier;
    } else {
      additionalCharge = entry.branch.parkingRate * overstayHours * entry.branch.overstayMultiplier;
    }

    await db.truckEntry.update({
      where: { id: entry.id },
      data: {
        status: "OVERSTAYED",
        overstayMinutes,
        totalCharge: entry.totalCharge + additionalCharge,
      },
    });

    // Send overstay alert
    await notifyOverstayAlert({
      branchId: entry.branchId,
      ticketId: entry.ticketId,
      plateNumber: entry.plateNumber,
      driverPhone: entry.driverPhone,
      overstayMinutes,
      additionalCharge,
    });
  }

  return { flagged: overstayed.length };
}

/**
 * Get truck entry by ticket ID
 */
export async function getTruckEntryByTicket(ticketId: string): Promise<ActionResult<TruckEntryWithRelations>> {
  try {
    const { user } = await requireAuth();

    const entry = await db.truckEntry.findUnique({
      where: { ticketId },
      include: {
        branch: { select: { id: true, name: true, location: true } },
        payments: true,
      },
    });

    if (!entry) {
      return { success: false, error: "Entry not found" };
    }

    if (user.role !== "SUPER_ADMIN" && user.branchId !== entry.branchId) {
      return { success: false, error: "Unauthorized" };
    }

    return { success: true, data: entry as TruckEntryWithRelations };
  } catch {
    return { success: false, error: "Failed to fetch entry" };
  }
}

/**
 * Get truck entry by ID
 */
export async function getTruckEntryById(id: string): Promise<ActionResult<TruckEntryWithRelations>> {
  try {
    const { user } = await requireAuth();

    const entry = await db.truckEntry.findUnique({
      where: { id },
      include: {
        branch: { select: { id: true, name: true, location: true } },
        payments: true,
      },
    });

    if (!entry) {
      return { success: false, error: "Entry not found" };
    }

    if (user.role !== "SUPER_ADMIN" && user.branchId !== entry.branchId) {
      return { success: false, error: "Unauthorized" };
    }

    return { success: true, data: entry as TruckEntryWithRelations };
  } catch {
    return { success: false, error: "Failed to fetch entry" };
  }
}
