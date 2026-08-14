/**
 * Audit Log Service
 * Records all system actions for compliance and tracking
 */

import { db } from "@/lib/db";
import type { AuditAction } from "@/lib/generated/prisma/client";
import { headers } from "next/headers";

export interface AuditLogInput {
  action: AuditAction;
  entityType: string;
  entityId?: string;
  userId?: string;
  branchId?: string;
  oldData?: Record<string, unknown>;
  newData?: Record<string, unknown>;
}

/**
 * Create an audit log entry
 */
export async function createAuditLog(input: AuditLogInput): Promise<void> {
  try {
    const headersList = await headers();
    const ipAddress = headersList.get("x-forwarded-for") || headersList.get("x-real-ip");
    const userAgent = headersList.get("user-agent");

    await db.auditLog.create({
      data: {
        action: input.action,
        entityType: input.entityType,
        entityId: input.entityId,
        userId: input.userId,
        branchId: input.branchId,
        oldData: input.oldData as object,
        newData: input.newData as object,
        ipAddress,
        userAgent,
      },
    });
  } catch (error) {
    console.error("[Audit] Failed to create audit log:", error);
  }
}

/**
 * Log a booking action
 */
export async function logBookingAction(
  action: AuditAction,
  bookingId: string,
  userId: string,
  branchId: string,
  data?: { old?: Record<string, unknown>; new?: Record<string, unknown> }
): Promise<void> {
  await createAuditLog({
    action,
    entityType: "Booking",
    entityId: bookingId,
    userId,
    branchId,
    oldData: data?.old,
    newData: data?.new,
  });
}

/**
 * Log a truck entry action
 */
export async function logTruckEntryAction(
  action: AuditAction,
  entryId: string,
  userId: string,
  branchId: string,
  data?: { old?: Record<string, unknown>; new?: Record<string, unknown> }
): Promise<void> {
  await createAuditLog({
    action,
    entityType: "TruckEntry",
    entityId: entryId,
    userId,
    branchId,
    oldData: data?.old,
    newData: data?.new,
  });
}

/**
 * Log a payment action
 */
export async function logPaymentAction(
  paymentId: string,
  userId: string,
  branchId: string,
  data?: Record<string, unknown>
): Promise<void> {
  await createAuditLog({
    action: "PAYMENT",
    entityType: "Payment",
    entityId: paymentId,
    userId,
    branchId,
    newData: data,
  });
}

/**
 * Log user login
 */
export async function logUserLogin(userId: string, branchId?: string): Promise<void> {
  await createAuditLog({
    action: "LOGIN",
    entityType: "User",
    entityId: userId,
    userId,
    branchId: branchId || undefined,
  });
}

/**
 * Log user logout
 */
export async function logUserLogout(userId: string, branchId?: string): Promise<void> {
  await createAuditLog({
    action: "LOGOUT",
    entityType: "User",
    entityId: userId,
    userId,
    branchId: branchId || undefined,
  });
}
