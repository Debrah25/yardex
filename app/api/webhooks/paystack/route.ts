import { NextRequest, NextResponse } from "next/server";
import { verifyWebhookSignature, toGHS } from "@/lib/services/paystack";
import { db } from "@/lib/db";
import { notifyPaymentReceipt } from "@/lib/services/notifications";

/**
 * Paystack Webhook Handler
 * Receives payment events from Paystack
 */
export async function POST(request: NextRequest) {
  try {
    const payload = await request.text();
    const signature = request.headers.get("x-paystack-signature");

    // Verify webhook signature
    if (signature) {
      const isValid = await verifyWebhookSignature(payload, signature);
      if (!isValid) {
        console.error("[Paystack Webhook] Invalid signature");
        return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
      }
    }

    const body = JSON.parse(payload);
    console.log("[Paystack Webhook] Event:", body.event);

    // Handle different event types
    switch (body.event) {
      case "charge.success":
        await handleChargeSuccess(body.data);
        break;
      
      case "transfer.success":
        console.log("[Paystack Webhook] Transfer success:", body.data.reference);
        break;
      
      case "transfer.failed":
        console.log("[Paystack Webhook] Transfer failed:", body.data.reference);
        break;
      
      default:
        console.log("[Paystack Webhook] Unhandled event:", body.event);
    }

    return NextResponse.json({ received: true });
  } catch (error) {
    console.error("[Paystack Webhook] Error:", error);
    return NextResponse.json(
      { error: "Webhook processing failed" },
      { status: 500 }
    );
  }
}

/**
 * Handle successful charge event
 */
async function handleChargeSuccess(data: {
  reference: string;
  amount: number;
  currency: string;
  channel: string;
  paid_at: string;
  metadata?: {
    bookingId?: string;
    truckEntryId?: string;
    lodgingId?: string;
    branchId?: string;
  };
}) {
  const { reference, amount, channel, metadata } = data;
  const amountGHS = toGHS(amount);

  console.log(`[Paystack Webhook] Charge success: ${reference} - GHS ${amountGHS}`);

  // Find existing payment by reference
  let payment = await db.payment.findFirst({
    where: { reference },
  });

  if (payment) {
    // Update existing payment
    await db.payment.update({
      where: { id: payment.id },
      data: {
        status: "COMPLETED",
        transactionId: reference,
        paidAt: new Date(data.paid_at),
      },
    });
  } else if (metadata?.branchId) {
    // Create new payment if metadata provides context
    payment = await db.payment.create({
      data: {
        reference,
        branchId: metadata.branchId,
        amount: amountGHS,
        method: channel === "mobile_money" ? "MOMO_MTN" : "CASH", // Simplified
        status: "COMPLETED",
        transactionId: reference,
        paidAt: new Date(data.paid_at),
        bookingId: metadata.bookingId,
        truckEntryId: metadata.truckEntryId,
        lodgingId: metadata.lodgingId,
      },
    });
  }

  if (!payment) {
    console.error("[Paystack Webhook] Could not find or create payment for:", reference);
    return;
  }

  // Update related entities
  if (payment.bookingId) {
    await db.booking.update({
      where: { id: payment.bookingId },
      data: {
        paidAmount: { increment: amountGHS },
        balanceDue: { decrement: amountGHS },
      },
    });

    // Get driver phone for notification
    const booking = await db.booking.findUnique({
      where: { id: payment.bookingId },
      select: { driverPhone: true },
    });

    if (booking?.driverPhone) {
      await notifyPaymentReceipt({
        branchId: payment.branchId,
        driverPhone: booking.driverPhone,
        receiptNumber: payment.receiptNumber || reference,
        amount: amountGHS,
        paymentMethod: channel,
        reference,
      });
    }
  }

  if (payment.truckEntryId) {
    await db.truckEntry.update({
      where: { id: payment.truckEntryId },
      data: {
        paidAmount: { increment: amountGHS },
      },
    });
  }

  if (payment.lodgingId) {
    await db.lodging.update({
      where: { id: payment.lodgingId },
      data: {
        paidAmount: { increment: amountGHS },
      },
    });
  }

  console.log("[Paystack Webhook] Payment processed successfully");
}

/**
 * Health check endpoint
 */
export async function GET() {
  return NextResponse.json({ status: "Paystack webhook active" });
}
