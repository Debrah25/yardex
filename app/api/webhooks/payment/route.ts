import { NextRequest, NextResponse } from "next/server";
import { processPaymentCallback } from "@/lib/services/payment";
import { notifyPaymentReceipt } from "@/lib/services/notifications";
import { db } from "@/lib/db";

const MTN_WEBHOOK_SECRET = process.env.MTN_MOMO_WEBHOOK_SECRET;
const VODAFONE_WEBHOOK_SECRET = process.env.VODAFONE_WEBHOOK_SECRET;
const AIRTELTIGO_WEBHOOK_SECRET = process.env.AIRTELTIGO_WEBHOOK_SECRET;

/**
 * Payment Webhook Handler
 * Receives payment callbacks from MoMo providers
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    console.log("[Payment Webhook] Received:", JSON.stringify(body));

    // Determine provider from headers or body
    const provider = 
      request.headers.get("x-provider") || 
      body.provider || 
      detectProvider(body);

    // Verify webhook signature based on provider
    const isValid = await verifyWebhookSignature(request, body, provider);
    if (!isValid) {
      console.error("[Payment Webhook] Invalid signature for provider:", provider);
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Normalize callback data
    const callbackData = normalizeCallbackData(body, provider);
    
    if (!callbackData.reference) {
      console.error("[Payment Webhook] Missing reference");
      return NextResponse.json({ error: "Bad request" }, { status: 400 });
    }

    // Process the callback
    const success = await processPaymentCallback(callbackData);

    if (success && callbackData.status === "SUCCESS") {
      // Get payment details for notification
      const payment = await db.payment.findFirst({
        where: { reference: callbackData.reference },
        include: {
          booking: { select: { driverPhone: true } },
          truckEntry: { select: { driverPhone: true } },
        },
      });

      if (payment) {
        const driverPhone = 
          payment.booking?.driverPhone || 
          payment.truckEntry?.driverPhone;

        if (driverPhone) {
          await notifyPaymentReceipt({
            branchId: payment.branchId,
            driverPhone,
            receiptNumber: payment.receiptNumber || payment.reference,
            amount: payment.amount,
            paymentMethod: payment.method,
            reference: payment.reference,
          });
        }
      }
    }

    return NextResponse.json({ success });
  } catch (error) {
    console.error("[Payment Webhook] Error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

/**
 * Detect payment provider from callback body
 */
function detectProvider(body: Record<string, unknown>): string {
  if (body.mtnReference || body.externalId) return "MTN";
  if (body.vodafoneReference) return "VODAFONE";
  if (body.airtelReference) return "AIRTELTIGO";
  return "UNKNOWN";
}

/**
 * Verify webhook signature based on provider
 */
async function verifyWebhookSignature(
  request: NextRequest,
  body: Record<string, unknown>,
  provider: string
): Promise<boolean> {
  const signature = request.headers.get("x-signature") || 
                   request.headers.get("x-webhook-signature");

  switch (provider) {
    case "MTN":
      if (!MTN_WEBHOOK_SECRET) return true; // Skip if not configured
      return signature === MTN_WEBHOOK_SECRET;
    case "VODAFONE":
      if (!VODAFONE_WEBHOOK_SECRET) return true;
      return signature === VODAFONE_WEBHOOK_SECRET;
    case "AIRTELTIGO":
      if (!AIRTELTIGO_WEBHOOK_SECRET) return true;
      return signature === AIRTELTIGO_WEBHOOK_SECRET;
    default:
      return true; // Allow unknown providers for development
  }
}

/**
 * Normalize callback data from different providers
 */
function normalizeCallbackData(
  body: Record<string, unknown>,
  provider: string
): {
  transactionId: string;
  status: "SUCCESS" | "FAILED";
  amount: number;
  reference: string;
  externalReference?: string;
} {
  switch (provider) {
    case "MTN":
      return {
        transactionId: (body.financialTransactionId || body.transactionId) as string,
        status: body.status === "SUCCESSFUL" ? "SUCCESS" : "FAILED",
        amount: parseFloat(body.amount as string) || 0,
        reference: (body.externalId || body.reference) as string,
        externalReference: body.mtnReference as string,
      };
    case "VODAFONE":
      return {
        transactionId: body.transactionId as string,
        status: body.status === "success" ? "SUCCESS" : "FAILED",
        amount: parseFloat(body.amount as string) || 0,
        reference: body.reference as string,
        externalReference: body.vodafoneReference as string,
      };
    case "AIRTELTIGO":
      return {
        transactionId: body.transactionId as string,
        status: body.status === "COMPLETED" ? "SUCCESS" : "FAILED",
        amount: parseFloat(body.amount as string) || 0,
        reference: body.reference as string,
        externalReference: body.airtelReference as string,
      };
    default:
      return {
        transactionId: body.transactionId as string || "",
        status: (body.status as string)?.toUpperCase() === "SUCCESS" ? "SUCCESS" : "FAILED",
        amount: parseFloat(body.amount as string) || 0,
        reference: body.reference as string || "",
      };
  }
}

/**
 * Health check endpoint
 */
export async function GET() {
  return NextResponse.json({ status: "Payment webhook active" });
}
