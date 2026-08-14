"use server";

/**
 * Paystack Payment Actions
 * Server actions for Paystack payment processing
 */

import { db } from "@/lib/db";
import { requireAuth, validateBranchAccess } from "@/lib/rbac";
import { logPaymentAction } from "@/lib/services/audit";
import {
  initializePayment,
  chargeMobileMoney,
  verifyPayment,
  getMoMoProvider,
  formatPhoneForPaystack,
  toPesewas,
  toGHS,
  isPaystackConfigured,
  getPublicKey,
} from "@/lib/services/paystack";
import { detectNetwork } from "@/lib/services/payment";
// Notification is handled via webhook
// import { notifyPaymentReceipt } from \"@/lib/services/notifications\";
import type { ActionResult } from "@/lib/types";

/**
 * Check if Paystack is available
 */
export async function checkPaystackAvailable(): Promise<{
  available: boolean;
  publicKey: string | null;
}> {
  return {
    available: isPaystackConfigured(),
    publicKey: getPublicKey(),
  };
}

/**
 * Initialize a Paystack payment (redirect flow)
 * Returns a URL for the customer to complete payment
 */
export async function initiatePaystackPayment(input: {
  branchId: string;
  amount: number;
  email: string;
  phone?: string;
  bookingId?: string;
  truckEntryId?: string;
  lodgingId?: string;
  callbackUrl?: string;
}): Promise<ActionResult<{ authorizationUrl: string; reference: string }>> {
  try {
    const { user } = await requireAuth();
    await validateBranchAccess(user, input.branchId);

    // Create payment record
    const payment = await db.payment.create({
      data: {
        branchId: input.branchId,
        amount: input.amount,
        method: "MOMO_MTN", // Will be updated after actual payment
        status: "PENDING",
        bookingId: input.bookingId,
        truckEntryId: input.truckEntryId,
        lodgingId: input.lodgingId,
        collectedById: user.id,
      },
    });

    // Initialize Paystack payment
    const result = await initializePayment({
      email: input.email,
      amount: toPesewas(input.amount),
      reference: payment.reference,
      callback_url: input.callbackUrl,
      channels: ["mobile_money", "card"],
      metadata: {
        bookingId: input.bookingId,
        truckEntryId: input.truckEntryId,
        lodgingId: input.lodgingId,
        branchId: input.branchId,
        custom_fields: [
          {
            display_name: "Branch ID",
            variable_name: "branch_id",
            value: input.branchId,
          },
        ],
      },
    });

    if (!result.success || !result.data) {
      await db.payment.update({
        where: { id: payment.id },
        data: { status: "FAILED" },
      });
      return { success: false, error: result.error || "Failed to initialize payment" };
    }

    await logPaymentAction(payment.id, user.id, input.branchId, {
      action: "PAYSTACK_INIT",
      amount: input.amount,
    });

    return {
      success: true,
      data: {
        authorizationUrl: result.data.authorization_url,
        reference: result.data.reference,
      },
      message: "Redirecting to payment page...",
    };
  } catch (error) {
    console.error("[Paystack] Init error:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to initiate payment",
    };
  }
}

/**
 * Charge Mobile Money directly (no redirect)
 * Customer receives a prompt on their phone
 */
export async function chargePaystackMoMo(input: {
  branchId: string;
  amount: number;
  phone: string;
  email?: string;
  bookingId?: string;
  truckEntryId?: string;
  lodgingId?: string;
}): Promise<ActionResult<{ reference: string; status: string; message: string }>> {
  try {
    const { user } = await requireAuth();
    await validateBranchAccess(user, input.branchId);

    // Detect network from phone number
    const network = detectNetwork(input.phone);
    if (!network) {
      return { success: false, error: "Could not detect mobile network" };
    }

    // Create payment record
    const payment = await db.payment.create({
      data: {
        branchId: input.branchId,
        amount: input.amount,
        method: network === "MTN" ? "MOMO_MTN" : network === "VODAFONE" ? "MOMO_VODAFONE" : "MOMO_AIRTELTIGO",
        status: "PENDING",
        momoNumber: input.phone,
        momoNetwork: network,
        bookingId: input.bookingId,
        truckEntryId: input.truckEntryId,
        lodgingId: input.lodgingId,
        collectedById: user.id,
      },
    });

    // Charge via Paystack
    const result = await chargeMobileMoney({
      email: input.email || `${input.phone}@momo.local`,
      amount: toPesewas(input.amount),
      reference: payment.reference,
      mobile_money: {
        phone: formatPhoneForPaystack(input.phone),
        provider: getMoMoProvider(network),
      },
      metadata: {
        bookingId: input.bookingId,
        truckEntryId: input.truckEntryId,
        lodgingId: input.lodgingId,
        branchId: input.branchId,
      },
    });

    if (!result.success || !result.data) {
      await db.payment.update({
        where: { id: payment.id },
        data: { status: "FAILED" },
      });
      return { success: false, error: result.error || "Failed to initiate payment" };
    }

    await logPaymentAction(payment.id, user.id, input.branchId, {
      action: "PAYSTACK_MOMO",
      amount: input.amount,
      network,
    });

    return {
      success: true,
      data: {
        reference: payment.reference,
        status: result.data.status,
        message: result.data.display_text,
      },
      message: result.data.display_text,
    };
  } catch (error) {
    console.error("[Paystack] MoMo charge error:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to charge",
    };
  }
}

/**
 * Verify a Paystack payment
 */
export async function verifyPaystackPayment(
  reference: string
): Promise<ActionResult<{
  status: string;
  amount: number;
  channel: string;
  paidAt: string | null;
  bookingReference?: string;
}>> {
  try {
    await requireAuth();

    const result = await verifyPayment(reference);

    if (!result.success || !result.data) {
      return { success: false, error: result.error || "Verification failed" };
    }

    const { status, amount, channel, paid_at } = result.data;

    // Fetch payment record to get booking reference
    const payment = await db.payment.findFirst({
      where: { reference },
      include: {
        booking: {
          select: { reference: true },
        },
      },
    });

    let bookingReference: string | undefined;

    // Update payment record if successful
    if (status === "success" && payment) {
      if (payment.status !== "COMPLETED") {
        await db.payment.update({
          where: { id: payment.id },
          data: {
            status: "COMPLETED",
            transactionId: reference,
            paidAt: new Date(paid_at),
          },
        });

        // Update related entities
        const amountGHS = toGHS(amount);
        
        if (payment.bookingId) {
          await db.booking.update({
            where: { id: payment.bookingId },
            data: {
              paidAmount: { increment: amountGHS },
              balanceDue: { decrement: amountGHS },
            },
          });
        }

        if (payment.truckEntryId) {
          await db.truckEntry.update({
            where: { id: payment.truckEntryId },
            data: { paidAmount: { increment: amountGHS } },
          });
        }
      }

      // Get booking reference if exists
      if (payment.booking) {
        bookingReference = payment.booking.reference;
      }
    }

    return {
      success: true,
      data: {
        status,
        amount: toGHS(amount),
        channel,
        paidAt: paid_at,
        bookingReference,
      },
    };
  } catch (error) {
    console.error("[Paystack] Verify error:", error);
    return { success: false, error: "Failed to verify payment" };
  }
}
