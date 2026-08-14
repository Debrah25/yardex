"use server";

/**
 * Booking Server Actions
 * Handles all booking-related operations
 */

import { db } from "@/lib/db";
import { requireAuth, validateBranchAccess, getBranchFilter } from "@/lib/rbac";
import { logBookingAction } from "@/lib/services/audit";
import { notifyBookingConfirmation } from "@/lib/services/notifications";
import { calculateCharges } from "@/lib/services/payment";
import { generateShortBookingReference } from "@/lib/utils/id-generator";
import { revalidatePath } from "next/cache";
import type { ServiceType, BookingType, BookingStatus } from "@/lib/generated/prisma/client";
import type { ActionResult, PaginatedResponse, FilterParams, CreateBookingInput, BookingWithRelations } from "@/lib/types";
import { DEFAULT_PAGE_SIZE } from "@/lib/constants";

/**
 * Create a new booking
 */
export async function createBooking(input: CreateBookingInput): Promise<ActionResult<{ id: string; reference: string }>> {
  try {
    const { user } = await requireAuth();
    
    // Validate branch access for staff
    if (user.role !== "SUPER_ADMIN" && input.bookingType !== "ONLINE") {
      await validateBranchAccess(user, input.branchId);
    }

    // Calculate charges
    const durationHours = Math.ceil(
      (input.checkOutDate.getTime() - input.checkInDate.getTime()) / (1000 * 60 * 60)
    );
    const nights = Math.ceil(durationHours / 24);
    
    const charges = await calculateCharges(
      input.branchId,
      input.serviceType,
      durationHours,
      nights
    );

    // Create or find driver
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

    // Check if driver is blacklisted
    if (driver.isBlacklisted) {
      return {
        success: false,
        error: `Driver is blacklisted: ${driver.blacklistReason || "Contact management"}`,
      };
    }

    // Generate short booking reference
    const reference = generateShortBookingReference();
    
    // Create booking
    const booking = await db.booking.create({
      data: {
        reference,
        branchId: input.branchId,
        driverId: driver.id,
        bookingType: input.bookingType,
        serviceType: input.serviceType,
        plateNumber: input.plateNumber.toUpperCase(),
        driverName: input.driverName,
        driverPhone: input.driverPhone,
        company: input.company,
        checkInDate: input.checkInDate,
        checkOutDate: input.checkOutDate,
        roomId: input.roomId,
        estimatedCost: charges.total,
        balanceDue: charges.total,
        notes: input.notes,
        status: "PENDING",
      },
      include: {
        branch: {
          select: { name: true },
        },
      },
    });

    // Log action
    await logBookingAction("CREATE", booking.id, user.id, input.branchId, {
      new: {
        reference: booking.reference,
        plateNumber: booking.plateNumber,
        serviceType: booking.serviceType,
        estimatedCost: booking.estimatedCost,
      },
    });

    // Send confirmation notification
    await notifyBookingConfirmation({
      id: booking.id,
      reference: booking.reference,
      branchId: booking.branchId,
      driverName: booking.driverName,
      driverPhone: booking.driverPhone,
      branch: booking.branch,
      serviceType: booking.serviceType,
      checkInDate: booking.checkInDate,
      estimatedCost: booking.estimatedCost,
    });

    revalidatePath("/dashboard/bookings");

    return {
      success: true,
      data: { id: booking.id, reference: booking.reference },
      message: "Booking created successfully",
    };
  } catch (error) {
    console.error("[Bookings] Create error:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to create booking",
    };
  }
}

/**
 * Create a public booking (online portal)
 */
export async function createPublicBooking(input: {
  branchId: string;
  serviceType: ServiceType;
  plateNumber: string;
  driverName: string;
  driverPhone: string;
  company?: string;
  checkInDate: Date;
  checkOutDate: Date;
  roomId?: string;
}): Promise<ActionResult<{ reference: string; bookingId: string; estimatedCost: number }>> {
  try {
    // Calculate charges
    const durationHours = Math.ceil(
      (input.checkOutDate.getTime() - input.checkInDate.getTime()) / (1000 * 60 * 60)
    );
    const nights = Math.ceil(durationHours / 24);
    
    const charges = await calculateCharges(
      input.branchId,
      input.serviceType,
      durationHours,
      nights
    );

    // Create or find driver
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
        error: "Unable to process booking. Please contact support.",
      };
    }

    // Generate short booking reference
    const reference = generateShortBookingReference();

    const booking = await db.booking.create({
      data: {
        reference,
        branchId: input.branchId,
        driverId: driver.id,
        bookingType: "ONLINE",
        serviceType: input.serviceType,
        plateNumber: input.plateNumber.toUpperCase(),
        driverName: input.driverName,
        driverPhone: input.driverPhone,
        company: input.company,
        checkInDate: input.checkInDate,
        checkOutDate: input.checkOutDate,
        roomId: input.roomId,
        estimatedCost: charges.total,
        balanceDue: charges.total,
        status: "PENDING",
      },
      include: {
        branch: { select: { name: true } },
      },
    });

    await notifyBookingConfirmation({
      id: booking.id,
      reference: booking.reference,
      branchId: booking.branchId,
      driverName: booking.driverName,
      driverPhone: booking.driverPhone,
      branch: booking.branch,
      serviceType: booking.serviceType,
      checkInDate: booking.checkInDate,
      estimatedCost: booking.estimatedCost,
    });

    return {
      success: true,
      data: {
        reference: booking.reference,
        bookingId: booking.id,
        estimatedCost: booking.estimatedCost,
      },
      message: "Booking created successfully",
    };
  } catch (error) {
    console.error("[Bookings] Public booking error:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to create booking",
    };
  }
}

/**
 * Get bookings with pagination and filters
 */
export async function getBookings(
  params: FilterParams & { page?: number; limit?: number }
): Promise<PaginatedResponse<BookingWithRelations>> {
  const { user } = await requireAuth();
  const branchFilter = getBranchFilter(user);

  const page = params.page || 1;
  const limit = Math.min(params.limit || DEFAULT_PAGE_SIZE, 100);
  const skip = (page - 1) * limit;

  const where = {
    ...branchFilter,
    ...(params.branchId && { branchId: params.branchId }),
    ...(params.status && { status: params.status as BookingStatus }),
    ...(params.search && {
      OR: [
        { plateNumber: { contains: params.search, mode: "insensitive" as const } },
        { reference: { contains: params.search, mode: "insensitive" as const } },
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
      checkInDate: { gte: params.dateFrom },
    }),
    ...(params.dateTo && {
      checkOutDate: { lte: params.dateTo },
    }),
    deletedAt: null,
  };

  const [bookings, total] = await Promise.all([
    db.booking.findMany({
      where,
      include: {
        branch: { select: { id: true, name: true, location: true } },
        room: { select: { id: true, roomNumber: true } },
      },
      orderBy: { createdAt: "desc" },
      skip,
      take: limit,
    }),
    db.booking.count({ where }),
  ]);

  return {
    data: bookings as BookingWithRelations[],
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
      hasMore: skip + bookings.length < total,
    },
  };
}

/**
 * Get booking by ID
 */
export async function getBookingById(id: string): Promise<ActionResult<BookingWithRelations>> {
  try {
    const { user } = await requireAuth();

    const booking = await db.booking.findUnique({
      where: { id },
      include: {
        branch: { select: { id: true, name: true, location: true } },
        room: { select: { id: true, roomNumber: true } },
        payments: true,
      },
    });

    if (!booking) {
      return { success: false, error: "Booking not found" };
    }

    if (user.role !== "SUPER_ADMIN" && user.branchId !== booking.branchId) {
      return { success: false, error: "Unauthorized" };
    }

    return { success: true, data: booking as BookingWithRelations };
  } catch (error) {
    return { success: false, error: "Failed to fetch booking" };
  }
}

/**
 * Get booking by reference (public)
 */
export async function getBookingByReference(reference: string): Promise<ActionResult<{
  reference: string;
  status: string;
  plateNumber: string;
  branchName: string;
  checkInDate: Date;
  checkOutDate: Date;
  estimatedCost: number;
  paidAmount: number;
  balanceDue: number;
}>> {
  try {
    const booking = await db.booking.findUnique({
      where: { reference },
      include: {
        branch: { select: { name: true } },
      },
    });

    if (!booking) {
      return { success: false, error: "Booking not found" };
    }

    return {
      success: true,
      data: {
        reference: booking.reference,
        status: booking.status,
        plateNumber: booking.plateNumber,
        branchName: booking.branch.name,
        checkInDate: booking.checkInDate,
        checkOutDate: booking.checkOutDate,
        estimatedCost: booking.estimatedCost,
        paidAmount: booking.paidAmount,
        balanceDue: booking.balanceDue,
      },
    };
  } catch (error) {
    return { success: false, error: "Failed to fetch booking" };
  }
}

/**
 * Update booking status
 */
export async function updateBookingStatus(
  id: string,
  status: BookingStatus
): Promise<ActionResult> {
  try {
    const { user } = await requireAuth();

    const booking = await db.booking.findUnique({ where: { id } });
    if (!booking) {
      return { success: false, error: "Booking not found" };
    }

    await validateBranchAccess(user, booking.branchId);

    const oldStatus = booking.status;
    await db.booking.update({
      where: { id },
      data: { status },
    });

    await logBookingAction("UPDATE", id, user.id, booking.branchId, {
      old: { status: oldStatus },
      new: { status },
    });

    revalidatePath("/dashboard/bookings");
    return { success: true, message: "Booking status updated" };
  } catch (error) {
    return { success: false, error: "Failed to update booking" };
  }
}

/**
 * Cancel booking
 */
export async function cancelBooking(id: string, reason?: string): Promise<ActionResult> {
  try {
    const { user } = await requireAuth();

    const booking = await db.booking.findUnique({ where: { id } });
    if (!booking) {
      return { success: false, error: "Booking not found" };
    }

    await validateBranchAccess(user, booking.branchId);

    if (booking.status === "ACTIVE" || booking.status === "COMPLETED") {
      return { success: false, error: "Cannot cancel active or completed booking" };
    }

    await db.booking.update({
      where: { id },
      data: {
        status: "CANCELLED",
        notes: reason ? `Cancelled: ${reason}` : booking.notes,
      },
    });

    await logBookingAction("UPDATE", id, user.id, booking.branchId, {
      old: { status: booking.status },
      new: { status: "CANCELLED", reason },
    });

    revalidatePath("/dashboard/bookings");
    return { success: true, message: "Booking cancelled" };
  } catch (error) {
    return { success: false, error: "Failed to cancel booking" };
  }
}

/**
 * Confirm booking and activate
 */
export async function confirmBooking(id: string): Promise<ActionResult> {
  try {
    const { user } = await requireAuth();

    const booking = await db.booking.findUnique({ where: { id } });
    if (!booking) {
      return { success: false, error: "Booking not found" };
    }

    await validateBranchAccess(user, booking.branchId);

    if (booking.status !== "PENDING") {
      return { success: false, error: "Only pending bookings can be confirmed" };
    }

    await db.booking.update({
      where: { id },
      data: {
        status: "CONFIRMED",
      },
    });

    await logBookingAction("UPDATE", id, user.id, booking.branchId, {
      old: { status: "PENDING" },
      new: { status: "CONFIRMED" },
    });

    revalidatePath("/dashboard/bookings");
    return { success: true, message: "Booking confirmed" };
  } catch (error) {
    return { success: false, error: "Failed to confirm booking" };
  }
}

/**
 * Check in a booking - converts it to truck entry and/or lodging entry based on service type
 */
export async function checkInBooking(
  bookingId: string,
  parkingSpot?: string,
  roomId?: string
): Promise<ActionResult<{ ticketId?: string; lodgingId?: string }>> {
  try {
    const { user } = await requireAuth();

    const booking = await db.booking.findUnique({
      where: { id: bookingId },
      include: {
        branch: {
          select: {
            id: true,
            name: true,
            parkingCapacity: true,
            parkingRate: true,
            parkingRateType: true,
            lodgingRate: true,
          },
        },
        driver: true,
        room: true,
      },
    });

    if (!booking) {
      return { success: false, error: "Booking not found" };
    }

    await validateBranchAccess(user, booking.branchId);

    // Check if booking can be checked in
    if (booking.status === "CANCELLED") {
      return { success: false, error: "Cannot check in a cancelled booking" };
    }

    if (booking.status === "ACTIVE" || booking.status === "COMPLETED") {
      return { success: false, error: "Booking is already checked in or completed" };
    }

    const serviceType = booking.serviceType;
    const needsParking = serviceType === "PARKING" || serviceType === "BOTH";
    const needsLodging = serviceType === "LODGING" || serviceType === "BOTH";

    // Validate room for lodging
    const effectiveRoomId = roomId || booking.roomId;
    if (needsLodging && !effectiveRoomId) {
      return { success: false, error: "Room selection is required for lodging bookings" };
    }

    // Check if booking is already checked in (for parking)
    if (needsParking) {
      const existingEntry = await db.truckEntry.findUnique({
        where: { bookingId },
      });
      if (existingEntry) {
        return { success: false, error: "Booking already checked in" };
      }
    }

    // Check if booking is already checked in (for lodging)
    if (needsLodging) {
      const existingLodging = await db.lodging.findUnique({
        where: { bookingId },
      });
      if (existingLodging) {
        return { success: false, error: "Booking already checked in" };
      }
    }

    // Check yard capacity for parking
    if (needsParking) {
      const activeCount = await db.truckEntry.count({
        where: {
          branchId: booking.branchId,
          status: { in: ["ACTIVE", "OVERSTAYED"] },
        },
      });

      if (activeCount >= booking.branch.parkingCapacity) {
        return { success: false, error: "Yard is at full capacity" };
      }
    }

    // Verify room availability for lodging
    if (needsLodging && effectiveRoomId) {
      const room = await db.room.findUnique({
        where: { id: effectiveRoomId },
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
    }

    // Calculate duration and charges
    const expectedExit = booking.checkOutDate;
    const durationHours = Math.ceil(
      (booking.checkOutDate.getTime() - booking.checkInDate.getTime()) / (1000 * 60 * 60)
    );
    const nights = Math.ceil(durationHours / 24);

    // Generate short ticket ID
    const { generateShortTicketId } = await import("@/lib/utils/id-generator");
    
    let ticketId: string | undefined;
    let lodgingId: string | undefined;

    // Use transaction to create all entries atomically
    await db.$transaction(async (tx) => {
      // Create truck entry for PARKING or BOTH
      if (needsParking) {
        let parkingCharge: number;
        if (booking.branch.parkingRateType === "PER_DAY") {
          const days = Math.ceil(durationHours / 24);
          parkingCharge = booking.branch.parkingRate * days;
        } else {
          parkingCharge = booking.branch.parkingRate * durationHours;
        }

        ticketId = generateShortTicketId();

        await tx.truckEntry.create({
          data: {
            ticketId,
            branchId: booking.branchId,
            driverId: booking.driverId,
            bookingId: booking.id,
            plateNumber: booking.plateNumber,
            driverName: booking.driverName,
            driverPhone: booking.driverPhone,
            company: booking.company,
            parkingSpot,
            expectedExit,
            totalCharge: parkingCharge,
            paidAmount: needsLodging ? 0 : booking.paidAmount, // Split paid amount for BOTH
            status: "ACTIVE",
          },
        });
      }

      // Create lodging entry for LODGING or BOTH
      if (needsLodging && effectiveRoomId) {
        const lodgingCharge = booking.branch.lodgingRate * nights;

        const newLodging = await tx.lodging.create({
          data: {
            branchId: booking.branchId,
            bookingId: booking.id,
            roomId: effectiveRoomId,
            driverId: booking.driverId,
            guestName: booking.driverName,
            guestPhone: booking.driverPhone,
            checkIn: new Date(),
            expectedCheckOut: booking.checkOutDate,
            nightsBooked: nights,
            totalCharge: lodgingCharge,
            paidAmount: needsParking ? booking.paidAmount : booking.paidAmount, // All paid to lodging for LODGING only
            status: "ACTIVE",
          },
        });

        lodgingId = newLodging.id;

        // Update room status to OCCUPIED
        await tx.room.update({
          where: { id: effectiveRoomId },
          data: { status: "OCCUPIED" },
        });
      }

      // Update booking status to ACTIVE
      await tx.booking.update({
        where: { id: bookingId },
        data: { status: "ACTIVE" },
      });

      // Update driver stats
      if (booking.driverId) {
        await tx.driver.update({
          where: { id: booking.driverId },
          data: { totalVisits: { increment: 1 } },
        });
      }
    });

    await logBookingAction("ENTRY", bookingId, user.id, booking.branchId, {
      new: {
        ticketId,
        lodgingId,
        parkingSpot,
        roomId: effectiveRoomId,
        serviceType,
      },
    });

    revalidatePath("/dashboard/bookings");
    revalidatePath("/dashboard/trucks");
    revalidatePath("/dashboard/lodging");

    // Build success message based on what was created
    let message = "Booking checked in successfully.";
    if (ticketId) message += ` Ticket: ${ticketId}`;
    if (lodgingId) message += ` Room assigned.`;

    return {
      success: true,
      data: { ticketId, lodgingId },
      message,
    };
  } catch (error) {
    console.error("[Bookings] Check-in error:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to check in booking",
    };
  }
}
