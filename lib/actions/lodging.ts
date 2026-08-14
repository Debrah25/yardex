"use server";

import { db } from "@/lib/db";
import { requireAuth, getBranchFilter } from "@/lib/rbac";
import { revalidatePath } from "next/cache";
import type { ActionResult } from "@/lib/types";
import type { PaymentMethod } from "@/lib/generated/prisma/client";
import { DEFAULT_PAGE_SIZE } from "@/lib/constants";

interface GetLodgingsParams {
  page?: number;
  status?: string;
  branchId?: string;
}

export async function getLodgings(params: GetLodgingsParams = {}) {
  const { user } = await requireAuth();
  const branchFilter = getBranchFilter(user);
  const page = params.page || 1;
  const take = DEFAULT_PAGE_SIZE;
  const skip = (page - 1) * take;

  const where = {
    ...(branchFilter.branchId ? { branchId: branchFilter.branchId } : {}),
    ...(params.branchId ? { branchId: params.branchId } : {}),
    ...(params.status ? { status: params.status as any } : {}),
    deletedAt: null,
  };

  const [data, total] = await Promise.all([
    db.lodging.findMany({
      where,
      include: {
        branch: { select: { id: true, name: true } },
        room: { select: { id: true, roomNumber: true, floor: true } },
      },
      orderBy: { createdAt: "desc" },
      take,
      skip,
    }),
    db.lodging.count({ where }),
  ]);

  return {
    data,
    pagination: {
      page,
      totalPages: Math.ceil(total / take),
      total,
      hasMore: skip + data.length < total,
    },
  };
}

export async function getRooms(branchId?: string) {
  const { user } = await requireAuth();
  const branchFilter = getBranchFilter(user);

  const rooms = await db.room.findMany({
    where: {
      ...(branchId ? { branchId } : branchFilter.branchId ? { branchId: branchFilter.branchId } : {}),
    },
    include: {
      branch: { select: { id: true, name: true } },
    },
    orderBy: [{ branchId: "asc" }, { floor: "asc" }, { roomNumber: "asc" }],
  });

  return rooms;
}

interface CreateRoomInput {
  branchId: string;
  roomNumber: string;
  floor?: number;
  capacity?: number;
  rate: number;
  amenities?: string[];
}

export async function createRoom(input: CreateRoomInput): Promise<ActionResult<{ id: string }>> {
  try {
    await requireAuth();

    const room = await db.room.create({
      data: {
        branchId: input.branchId,
        roomNumber: input.roomNumber,
        floor: input.floor || 1,
        capacity: input.capacity || 1,
        rate: input.rate,
        amenities: input.amenities || [],
      },
    });

    revalidatePath("/dashboard/lodging");

    return {
      success: true,
      data: { id: room.id },
      message: "Room created successfully",
    };
  } catch (error) {
    console.error("[Lodging] Create room error:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to create room",
    };
  }
}

export async function updateRoom(
  id: string,
  input: Partial<CreateRoomInput>
): Promise<ActionResult> {
  try {
    await requireAuth();

    await db.room.update({
      where: { id },
      data: input,
    });

    revalidatePath("/dashboard/lodging");

    return { success: true, message: "Room updated successfully" };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to update room",
    };
  }
}

export async function updateRoomStatus(
  id: string,
  status: "AVAILABLE" | "OCCUPIED" | "MAINTENANCE"
): Promise<ActionResult> {
  try {
    await requireAuth();

    await db.room.update({
      where: { id },
      data: { status },
    });

    revalidatePath("/dashboard/lodging");

    return { success: true, message: "Room status updated" };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to update room status",
    };
  }
}

export async function checkOutLodging(id: string): Promise<ActionResult> {
  try {
    await requireAuth();

    const lodging = await db.lodging.findUnique({
      where: { id },
      include: { room: true },
    });

    if (!lodging) {
      return { success: false, error: "Lodging not found" };
    }

    await db.$transaction([
      db.lodging.update({
        where: { id },
        data: {
          actualCheckOut: new Date(),
          status: "COMPLETED",
        },
      }),
      db.room.update({
        where: { id: lodging.roomId },
        data: { status: "AVAILABLE" },
      }),
    ]);

    revalidatePath("/dashboard/lodging");

    return { success: true, message: "Guest checked out successfully" };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to check out",
    };
  }
}

/**
 * Get available rooms for a date range
 */
export async function getAvailableRooms(
  branchId: string,
  checkInDate: Date,
  checkOutDate: Date
) {
  await requireAuth();

  // Find rooms that are:
  // 1. In the specified branch
  // 2. Not in MAINTENANCE status
  // 3. Not booked for overlapping dates
  const rooms = await db.room.findMany({
    where: {
      branchId,
      status: { not: "MAINTENANCE" },
      NOT: {
        OR: [
          // Room has active lodging entry
          {
            lodgings: {
              some: {
                status: "ACTIVE",
              },
            },
          },
          // Room is booked for overlapping dates
          {
            bookings: {
              some: {
                checkInDate: { lte: checkOutDate },
                checkOutDate: { gte: checkInDate },
                status: { in: ["PENDING", "CONFIRMED", "ACTIVE"] },
                serviceType: { in: ["LODGING", "BOTH"] },
              },
            },
          },
        ],
      },
    },
    include: {
      branch: { select: { id: true, name: true, lodgingRate: true } },
    },
    orderBy: [{ floor: "asc" }, { roomNumber: "asc" }],
  });

  return rooms;
}

interface CreateLodgingEntryInput {
  branchId: string;
  bookingId?: string;
  roomId: string;
  guestName: string;
  guestPhone: string;
  driverId?: string;
  checkIn?: Date;
  expectedCheckOut: Date;
  nightsBooked: number;
  totalCharge: number;
  paidAmount?: number;
}

/**
 * Record a payment for a lodging entry
 */
export async function recordLodgingPayment(
  lodgingId: string,
  payment: {
    amount: number;
    method: PaymentMethod;
  }
): Promise<ActionResult> {
  try {
    const { user } = await requireAuth();

    const lodging = await db.lodging.findUnique({
      where: { id: lodgingId },
    });

    if (!lodging) {
      return { success: false, error: "Lodging not found" };
    }

    // Create payment record and update lodging paidAmount in transaction
    await db.$transaction([
      db.payment.create({
        data: {
          branchId: lodging.branchId,
          lodgingId: lodging.id,
          driverId: lodging.driverId,
          amount: payment.amount,
          method: payment.method,
          status: "COMPLETED",
        },
      }),
      db.lodging.update({
        where: { id: lodgingId },
        data: {
          paidAmount: { increment: payment.amount },
        },
      }),
    ]);

    revalidatePath("/dashboard/lodging");

    return { success: true, message: "Payment recorded successfully" };
  } catch (error) {
    console.error("[Lodging] Record payment error:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to record payment",
    };
  }
}

/**
 * Create a lodging entry (for check-in)
 */
export async function createLodgingEntry(
  input: CreateLodgingEntryInput
): Promise<ActionResult<{ id: string }>> {
  try {
    const { user } = await requireAuth();

    // Verify room is available
    const room = await db.room.findUnique({
      where: { id: input.roomId },
    });

    if (!room) {
      return { success: false, error: "Room not found" };
    }

    if (room.status === "OCCUPIED") {
      return { success: false, error: "Room is already occupied" };
    }

    if (room.status === "MAINTENANCE") {
      return { success: false, error: "Room is under maintenance" };
    }

    // Create lodging entry and update room status in a transaction
    const lodging = await db.$transaction(async (tx) => {
      // Create lodging entry
      const newLodging = await tx.lodging.create({
        data: {
          branchId: input.branchId,
          bookingId: input.bookingId,
          roomId: input.roomId,
          driverId: input.driverId,
          guestName: input.guestName,
          guestPhone: input.guestPhone,
          checkIn: input.checkIn || new Date(),
          expectedCheckOut: input.expectedCheckOut,
          nightsBooked: input.nightsBooked,
          totalCharge: input.totalCharge,
          paidAmount: input.paidAmount || 0,
          status: "ACTIVE",
        },
      });

      // Update room status to OCCUPIED
      await tx.room.update({
        where: { id: input.roomId },
        data: { status: "OCCUPIED" },
      });

      return newLodging;
    });

    revalidatePath("/dashboard/lodging");

    return {
      success: true,
      data: { id: lodging.id },
      message: "Lodging entry created successfully",
    };
  } catch (error) {
    console.error("[Lodging] Create lodging entry error:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to create lodging entry",
    };
  }
}
