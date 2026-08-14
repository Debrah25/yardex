"use server";

/**
 * Payment Server Actions
 * Handles all payment-related operations
 */

import { db } from "@/lib/db";
import { requireAuth, validateBranchAccess, getBranchFilter } from "@/lib/rbac";
import { logPaymentAction } from "@/lib/services/audit";
import { notifyPaymentReceipt } from "@/lib/services/notifications";
import { initiateMoMoPayment, recordCashPayment, detectNetwork, getPaymentMethodFromNetwork } from "@/lib/services/payment";
import { revalidatePath } from "next/cache";
import type { PaymentMethod, PaymentStatus } from "@/lib/generated/prisma/client";
import type { ActionResult, PaginatedResponse, FilterParams } from "@/lib/types";
import { CURRENCY_SYMBOL, DEFAULT_PAGE_SIZE } from "@/lib/constants";

interface PaymentWithRelations {
  id: string;
  reference: string;
  branchId: string;
  branch: { id: string; name: string };
  amount: number;
  method: PaymentMethod;
  status: PaymentStatus;
  receiptNumber: string | null;
  transactionId: string | null;
  paidAt: Date | null;
  createdAt: Date;
  booking?: { reference: string } | null;
  truckEntry?: { ticketId: string } | null;
}

/**
 * Initiate Mobile Money payment
 */
export async function initiateMoMoPaymentAction(input: {
  branchId: string;
  amount: number;
  phone: string;
  bookingId?: string;
  truckEntryId?: string;
  lodgingId?: string;
  description?: string;
}): Promise<ActionResult<{ paymentId: string; reference: string; status: string }>> {
  try {
    const { user } = await requireAuth();
    await validateBranchAccess(user, input.branchId);

    // Check if Mobile Money payments are enabled
    const { isFeatureEnabledForBranch } = await import("@/lib/services/feature-flags");
    const momoEnabled = await isFeatureEnabledForBranch("MOBILE_MONEY_PAYMENTS", input.branchId);
    if (!momoEnabled) {
      return { success: false, error: "Mobile Money payments are not available. Please use Paystack instead." };
    }

    const network = detectNetwork(input.phone);
    if (!network) {
      return { success: false, error: "Could not detect mobile network from phone number" };
    }

    // Create payment record
    const payment = await db.payment.create({
      data: {
        branchId: input.branchId,
        amount: input.amount,
        method: getPaymentMethodFromNetwork(network),
        status: "PENDING",
        momoNumber: input.phone,
        momoNetwork: network,
        bookingId: input.bookingId,
        truckEntryId: input.truckEntryId,
        lodgingId: input.lodgingId,
        collectedById: user.id,
      },
    });

    // Initiate MoMo payment
    const result = await initiateMoMoPayment({
      amount: input.amount,
      phone: input.phone,
      network,
      reference: payment.reference,
      description: input.description || "Cannaland Terminal Payment",
    });

    if (!result.success) {
      await db.payment.update({
        where: { id: payment.id },
        data: { status: "FAILED" },
      });
      return { success: false, error: result.message };
    }

    await db.payment.update({
      where: { id: payment.id },
      data: { transactionId: result.transactionId },
    });

    await logPaymentAction(payment.id, user.id, input.branchId, {
      amount: input.amount,
      method: network,
      status: "PENDING",
    });

    return {
      success: true,
      data: {
        paymentId: payment.id,
        reference: payment.reference,
        status: "PENDING",
      },
      message: result.message,
    };
  } catch (error) {
    console.error("[Payments] MoMo initiation error:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to initiate payment",
    };
  }
}

/**
 * Record cash payment
 */
export async function recordCashPaymentAction(input: {
  branchId: string;
  amount: number;
  bookingId?: string;
  truckEntryId?: string;
  lodgingId?: string;
  driverId?: string;
  notes?: string;
}): Promise<ActionResult<{ paymentId: string; receiptNumber: string }>> {
  try {
    const { user } = await requireAuth();
    await validateBranchAccess(user, input.branchId);

    // Check if Cash payments are enabled
    const { isFeatureEnabledForBranch } = await import("@/lib/services/feature-flags");
    const cashEnabled = await isFeatureEnabledForBranch("CASH_PAYMENTS", input.branchId);
    if (!cashEnabled) {
      return { success: false, error: "Cash payments are not available. Please use Paystack instead." };
    }

    const result = await recordCashPayment(input.branchId, input.amount, user.id, {
      bookingId: input.bookingId,
      truckEntryId: input.truckEntryId,
      lodgingId: input.lodgingId,
      driverId: input.driverId,
      notes: input.notes,
    });

    if (!result.success || !result.payment) {
      return { success: false, error: result.error || "Failed to record payment" };
    }

    // Get driver phone for notification
    let driverPhone: string | undefined;
    if (input.bookingId) {
      const booking = await db.booking.findUnique({
        where: { id: input.bookingId },
        select: { driverPhone: true },
      });
      driverPhone = booking?.driverPhone;
    } else if (input.truckEntryId) {
      const entry = await db.truckEntry.findUnique({
        where: { id: input.truckEntryId },
        select: { driverPhone: true },
      });
      driverPhone = entry?.driverPhone;
    }

    // Send receipt notification
    if (driverPhone) {
      const payment = await db.payment.findUnique({
        where: { id: result.payment.id },
        select: { receiptNumber: true },
      });

      await notifyPaymentReceipt({
        branchId: input.branchId,
        driverPhone,
        receiptNumber: payment?.receiptNumber || result.payment.reference,
        amount: input.amount,
        paymentMethod: "Cash",
        reference: result.payment.reference,
      });
    }

    await logPaymentAction(result.payment.id, user.id, input.branchId, {
      amount: input.amount,
      method: "CASH",
      status: "COMPLETED",
    });

    revalidatePath("/dashboard/payments");

    return {
      success: true,
      data: {
        paymentId: result.payment.id,
        receiptNumber: `RCP-${result.payment.id.slice(0, 8).toUpperCase()}`,
      },
      message: "Cash payment recorded successfully",
    };
  } catch (error) {
    console.error("[Payments] Cash payment error:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to record payment",
    };
  }
}

/**
 * Get payments with pagination and filters
 */
export async function getPayments(
  params: FilterParams & { page?: number; limit?: number; method?: PaymentMethod }
): Promise<PaginatedResponse<PaymentWithRelations>> {
  const { user } = await requireAuth();
  const branchFilter = getBranchFilter(user);

  const page = params.page || 1;
  const limit = Math.min(params.limit || DEFAULT_PAGE_SIZE, 100);
  const skip = (page - 1) * limit;

  const where = {
    ...branchFilter,
    ...(params.branchId && { branchId: params.branchId }),
    ...(params.status && { status: params.status as PaymentStatus }),
    ...(params.method && { method: params.method }),
    ...(params.dateFrom && { createdAt: { gte: params.dateFrom } }),
    ...(params.dateTo && { createdAt: { lte: params.dateTo } }),
  };

  const [payments, total] = await Promise.all([
    db.payment.findMany({
      where,
      include: {
        branch: { select: { id: true, name: true } },
        booking: { select: { reference: true } },
        truckEntry: { select: { ticketId: true } },
      },
      orderBy: { createdAt: "desc" },
      skip,
      take: limit,
    }),
    db.payment.count({ where }),
  ]);

  return {
    data: payments as PaymentWithRelations[],
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
      hasMore: skip + payments.length < total,
    },
  };
}

/**
 * Get payment summary for a branch
 */
export async function getPaymentSummary(branchId?: string): Promise<{
  todayTotal: number;
  weekTotal: number;
  monthTotal: number;
  pendingAmount: number;
  cashTotal: number;
  momoTotal: number;
}> {
  const { user } = await requireAuth();
  
  const targetBranchId = branchId || (user.role !== "SUPER_ADMIN" ? user.branchId : undefined);
  
  const now = new Date();
  const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfWeek = new Date(startOfDay);
  startOfWeek.setDate(startOfWeek.getDate() - startOfWeek.getDay());
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  const branchWhere = targetBranchId ? { branchId: targetBranchId } : {};

  const [todayPayments, weekPayments, monthPayments, pendingPayments] = await Promise.all([
    db.payment.aggregate({
      where: {
        ...branchWhere,
        status: "COMPLETED",
        paidAt: { gte: startOfDay },
      },
      _sum: { amount: true },
    }),
    db.payment.aggregate({
      where: {
        ...branchWhere,
        status: "COMPLETED",
        paidAt: { gte: startOfWeek },
      },
      _sum: { amount: true },
    }),
    db.payment.aggregate({
      where: {
        ...branchWhere,
        status: "COMPLETED",
        paidAt: { gte: startOfMonth },
      },
      _sum: { amount: true },
    }),
    db.payment.aggregate({
      where: {
        ...branchWhere,
        status: "PENDING",
      },
      _sum: { amount: true },
    }),
  ]);

  const [cashPayments, momoPayments] = await Promise.all([
    db.payment.aggregate({
      where: {
        ...branchWhere,
        status: "COMPLETED",
        method: "CASH",
        paidAt: { gte: startOfMonth },
      },
      _sum: { amount: true },
    }),
    db.payment.aggregate({
      where: {
        ...branchWhere,
        status: "COMPLETED",
        method: { in: ["MOMO_MTN", "MOMO_VODAFONE", "MOMO_AIRTELTIGO"] },
        paidAt: { gte: startOfMonth },
      },
      _sum: { amount: true },
    }),
  ]);

  return {
    todayTotal: todayPayments._sum.amount || 0,
    weekTotal: weekPayments._sum.amount || 0,
    monthTotal: monthPayments._sum.amount || 0,
    pendingAmount: pendingPayments._sum.amount || 0,
    cashTotal: cashPayments._sum.amount || 0,
    momoTotal: momoPayments._sum.amount || 0,
  };
}

/**
 * Get unpaid balance for a booking/entry
 */
export async function getUnpaidBalance(
  type: "booking" | "truckEntry" | "lodging",
  id: string
): Promise<ActionResult<{ totalCharge: number; paidAmount: number; balance: number }>> {
  try {
    let record: { totalCharge?: number; estimatedCost?: number; paidAmount: number } | null = null;

    switch (type) {
      case "booking":
        record = await db.booking.findUnique({
          where: { id },
          select: { estimatedCost: true, paidAmount: true },
        });
        break;
      case "truckEntry":
        record = await db.truckEntry.findUnique({
          where: { id },
          select: { totalCharge: true, paidAmount: true },
        });
        break;
      case "lodging":
        record = await db.lodging.findUnique({
          where: { id },
          select: { totalCharge: true, paidAmount: true },
        });
        break;
    }

    if (!record) {
      return { success: false, error: "Record not found" };
    }

    const totalCharge = record.totalCharge ?? record.estimatedCost ?? 0;
    const balance = totalCharge - record.paidAmount;

    return {
      success: true,
      data: { totalCharge, paidAmount: record.paidAmount, balance },
    };
  } catch {
    return { success: false, error: "Failed to calculate balance" };
  }
}
