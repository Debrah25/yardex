/**
 * Payment Service - Mobile Money Abstraction
 * Supports MTN, Vodafone, and AirtelTigo Mobile Money
 */

import { db } from "@/lib/db";
import type { PaymentMethod, PaymentStatus } from "@/lib/generated/prisma/client";

// Environment variables for different MoMo providers
const MTN_API_URL = process.env.MTN_MOMO_API_URL;
const MTN_API_KEY = process.env.MTN_MOMO_API_KEY;
const MTN_USER_ID = process.env.MTN_MOMO_USER_ID;

const VODAFONE_API_URL = process.env.VODAFONE_API_URL;
const VODAFONE_API_KEY = process.env.VODAFONE_API_KEY;

const AIRTELTIGO_API_URL = process.env.AIRTELTIGO_API_URL;
const AIRTELTIGO_API_KEY = process.env.AIRTELTIGO_API_KEY;

export interface MoMoPaymentRequest {
  amount: number;
  phone: string;
  network: "MTN" | "VODAFONE" | "AIRTELTIGO";
  reference: string;
  description: string;
  callbackUrl?: string;
}

export interface MoMoPaymentResponse {
  success: boolean;
  transactionId?: string;
  message: string;
  status: "PENDING" | "SUCCESS" | "FAILED";
  externalReference?: string;
}

export interface PaymentCallbackData {
  transactionId: string;
  status: "SUCCESS" | "FAILED";
  amount: number;
  reference: string;
  externalReference?: string;
}

/**
 * Detect network from phone number
 */
export function detectNetwork(phone: string): "MTN" | "VODAFONE" | "AIRTELTIGO" | null {
  const cleaned = phone.replace(/\D/g, "");
  const prefix = cleaned.startsWith("233") 
    ? cleaned.substring(3, 5) 
    : cleaned.startsWith("0") 
      ? cleaned.substring(1, 3) 
      : cleaned.substring(0, 2);

  const mtnPrefixes = ["24", "25", "53", "54", "55", "59"];
  const vodafonePrefixes = ["20", "50"];
  const airteltigoPrefixes = ["26", "27", "56", "57"];

  if (mtnPrefixes.includes(prefix)) return "MTN";
  if (vodafonePrefixes.includes(prefix)) return "VODAFONE";
  if (airteltigoPrefixes.includes(prefix)) return "AIRTELTIGO";
  
  return null;
}

/**
 * Format phone for MoMo API
 */
function formatPhone(phone: string): string {
  let cleaned = phone.replace(/\D/g, "");
  if (cleaned.startsWith("0")) {
    cleaned = "233" + cleaned.substring(1);
  }
  if (!cleaned.startsWith("233") && cleaned.length === 9) {
    cleaned = "233" + cleaned;
  }
  return cleaned;
}

/**
 * Initiate MTN Mobile Money payment
 */
async function initiateMTNPayment(request: MoMoPaymentRequest): Promise<MoMoPaymentResponse> {
  if (!MTN_API_URL || !MTN_API_KEY) {
    console.log("[Payment] MTN MoMo not configured, simulating...");
    return simulatePayment(request);
  }

  try {
    const response = await fetch(`${MTN_API_URL}/v1_0/requesttopay`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${MTN_API_KEY}`,
        "X-Reference-Id": request.reference,
        "X-Target-Environment": process.env.NODE_ENV === "production" ? "mtncameroon" : "sandbox",
        "Ocp-Apim-Subscription-Key": MTN_USER_ID || "",
      },
      body: JSON.stringify({
        amount: request.amount.toString(),
        currency: "GHS",
        externalId: request.reference,
        payer: {
          partyIdType: "MSISDN",
          partyId: formatPhone(request.phone),
        },
        payerMessage: request.description,
        payeeNote: `Cannaland Terminal - ${request.reference}`,
      }),
    });

    if (response.status === 202) {
      return {
        success: true,
        transactionId: request.reference,
        message: "Payment initiated. Awaiting confirmation.",
        status: "PENDING",
      };
    }

    const data = await response.json();
    return {
      success: false,
      message: data.message || "Payment initiation failed",
      status: "FAILED",
    };
  } catch (error) {
    console.error("[Payment] MTN error:", error);
    return {
      success: false,
      message: "Network error",
      status: "FAILED",
    };
  }
}

/**
 * Initiate Vodafone Cash payment
 */
async function initiateVodafonePayment(request: MoMoPaymentRequest): Promise<MoMoPaymentResponse> {
  if (!VODAFONE_API_URL || !VODAFONE_API_KEY) {
    console.log("[Payment] Vodafone Cash not configured, simulating...");
    return simulatePayment(request);
  }

  try {
    const response = await fetch(`${VODAFONE_API_URL}/payment/initiate`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${VODAFONE_API_KEY}`,
      },
      body: JSON.stringify({
        amount: request.amount,
        phone: formatPhone(request.phone),
        reference: request.reference,
        description: request.description,
        callbackUrl: request.callbackUrl,
      }),
    });

    const data = await response.json();

    if (response.ok && data.success) {
      return {
        success: true,
        transactionId: data.transactionId,
        message: "Payment initiated. Check your phone to approve.",
        status: "PENDING",
        externalReference: data.externalReference,
      };
    }

    return {
      success: false,
      message: data.message || "Payment initiation failed",
      status: "FAILED",
    };
  } catch (error) {
    console.error("[Payment] Vodafone error:", error);
    return {
      success: false,
      message: "Network error",
      status: "FAILED",
    };
  }
}

/**
 * Initiate AirtelTigo Money payment
 */
async function initiateAirtelTigoPayment(request: MoMoPaymentRequest): Promise<MoMoPaymentResponse> {
  if (!AIRTELTIGO_API_URL || !AIRTELTIGO_API_KEY) {
    console.log("[Payment] AirtelTigo Money not configured, simulating...");
    return simulatePayment(request);
  }

  try {
    const response = await fetch(`${AIRTELTIGO_API_URL}/payment/collect`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${AIRTELTIGO_API_KEY}`,
      },
      body: JSON.stringify({
        amount: request.amount,
        msisdn: formatPhone(request.phone),
        reference: request.reference,
        narration: request.description,
      }),
    });

    const data = await response.json();

    if (response.ok && data.success) {
      return {
        success: true,
        transactionId: data.transactionId,
        message: "Payment initiated. Approve on your phone.",
        status: "PENDING",
        externalReference: data.reference,
      };
    }

    return {
      success: false,
      message: data.message || "Payment initiation failed",
      status: "FAILED",
    };
  } catch (error) {
    console.error("[Payment] AirtelTigo error:", error);
    return {
      success: false,
      message: "Network error",
      status: "FAILED",
    };
  }
}

/**
 * Simulate payment for development/testing
 */
function simulatePayment(request: MoMoPaymentRequest): MoMoPaymentResponse {
  console.log("[Payment] Simulating payment:", request);
  return {
    success: true,
    transactionId: `SIM-${Date.now()}`,
    message: "Payment simulated successfully",
    status: "PENDING",
  };
}

/**
 * Initiate Mobile Money payment
 */
export async function initiateMoMoPayment(request: MoMoPaymentRequest): Promise<MoMoPaymentResponse> {
  console.log(`[Payment] Initiating ${request.network} payment for GHS ${request.amount}`);

  switch (request.network) {
    case "MTN":
      return initiateMTNPayment(request);
    case "VODAFONE":
      return initiateVodafonePayment(request);
    case "AIRTELTIGO":
      return initiateAirtelTigoPayment(request);
    default:
      return {
        success: false,
        message: "Unsupported network",
        status: "FAILED",
      };
  }
}

/**
 * Process payment callback from MoMo provider
 */
export async function processPaymentCallback(data: PaymentCallbackData): Promise<boolean> {
  try {
    const payment = await db.payment.findFirst({
      where: { reference: data.reference },
      include: {
        booking: true,
        truckEntry: true,
        lodging: true,
      },
    });

    if (!payment) {
      console.error("[Payment] Payment not found for reference:", data.reference);
      return false;
    }

    const newStatus: PaymentStatus = data.status === "SUCCESS" ? "COMPLETED" : "FAILED";

    await db.payment.update({
      where: { id: payment.id },
      data: {
        status: newStatus,
        transactionId: data.transactionId,
        paidAt: data.status === "SUCCESS" ? new Date() : undefined,
      },
    });

    // Update related entities if payment successful
    if (data.status === "SUCCESS") {
      if (payment.bookingId) {
        await db.booking.update({
          where: { id: payment.bookingId },
          data: {
            paidAmount: { increment: payment.amount },
            balanceDue: { decrement: payment.amount },
          },
        });
      }

      if (payment.truckEntryId) {
        await db.truckEntry.update({
          where: { id: payment.truckEntryId },
          data: {
            paidAmount: { increment: payment.amount },
          },
        });
      }

      if (payment.lodgingId) {
        await db.lodging.update({
          where: { id: payment.lodgingId },
          data: {
            paidAmount: { increment: payment.amount },
          },
        });
      }
    }

    console.log(`[Payment] Callback processed: ${data.reference} - ${newStatus}`);
    return true;
  } catch (error) {
    console.error("[Payment] Failed to process callback:", error);
    return false;
  }
}

/**
 * Record cash payment
 */
export async function recordCashPayment(
  branchId: string,
  amount: number,
  collectedById: string,
  options: {
    bookingId?: string;
    truckEntryId?: string;
    lodgingId?: string;
    driverId?: string;
    notes?: string;
  }
): Promise<{ success: boolean; payment?: { id: string; reference: string }; error?: string }> {
  try {
    const payment = await db.payment.create({
      data: {
        branchId,
        amount,
        method: "CASH",
        status: "COMPLETED",
        paidAt: new Date(),
        collectedById,
        receiptNumber: `RCP-${Date.now()}`,
        ...options,
      },
      select: {
        id: true,
        reference: true,
      },
    });

    // Update related entities
    if (options.bookingId) {
      await db.booking.update({
        where: { id: options.bookingId },
        data: {
          paidAmount: { increment: amount },
          balanceDue: { decrement: amount },
        },
      });
    }

    if (options.truckEntryId) {
      await db.truckEntry.update({
        where: { id: options.truckEntryId },
        data: {
          paidAmount: { increment: amount },
        },
      });
    }

    if (options.lodgingId) {
      await db.lodging.update({
        where: { id: options.lodgingId },
        data: {
          paidAmount: { increment: amount },
        },
      });
    }

    return { success: true, payment };
  } catch (error) {
    console.error("[Payment] Failed to record cash payment:", error);
    return { success: false, error: "Failed to record payment" };
  }
}

/**
 * Get payment method from enum
 */
export function getPaymentMethodFromNetwork(network: "MTN" | "VODAFONE" | "AIRTELTIGO"): PaymentMethod {
  switch (network) {
    case "MTN":
      return "MOMO_MTN";
    case "VODAFONE":
      return "MOMO_VODAFONE";
    case "AIRTELTIGO":
      return "MOMO_AIRTELTIGO";
  }
}

/**
 * Calculate charges based on branch pricing
 * Supports both per-hour and per-day parking rates
 */
export async function calculateCharges(
  branchId: string,
  serviceType: "PARKING" | "LODGING" | "BOTH",
  durationHours: number,
  nights: number = 0
): Promise<{ parkingCharge: number; lodgingCharge: number; total: number }> {
  const branch = await db.branch.findUnique({
    where: { id: branchId },
    select: {
      parkingRate: true,
      parkingRateType: true,
      lodgingRate: true,
    },
  });

  if (!branch) {
    throw new Error("Branch not found");
  }

  let parkingCharge = 0;
  let lodgingCharge = 0;

  if (serviceType === "PARKING" || serviceType === "BOTH") {
    if (branch.parkingRateType === "PER_DAY") {
      // Calculate based on days (round up partial days)
      const days = Math.ceil(durationHours / 24);
      parkingCharge = branch.parkingRate * days;
    } else {
      // Calculate based on hours (default: PER_HOUR)
      parkingCharge = branch.parkingRate * durationHours;
    }
  }

  if (serviceType === "LODGING" || serviceType === "BOTH") {
    lodgingCharge = branch.lodgingRate * (nights || 1);
  }

  return {
    parkingCharge,
    lodgingCharge,
    total: parkingCharge + lodgingCharge,
  };
}
