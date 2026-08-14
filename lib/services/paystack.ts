/**
 * Paystack Payment Service
 * Unified payment gateway for Mobile Money, Cards, and Bank Transfers
 * 
 * Supported channels in Ghana:
 * - mobile_money (MTN, Vodafone, AirtelTigo)
 * - card (Visa, Mastercard)
 * - bank_transfer
 */

const PAYSTACK_SECRET_KEY = process.env.PAYSTACK_SECRET_KEY;
const PAYSTACK_PUBLIC_KEY = process.env.PAYSTACK_PUBLIC_KEY;
const PAYSTACK_API_URL = "https://api.paystack.co";

export interface PaystackInitializeParams {
  email: string;
  amount: number; // Amount in pesewas (GHS * 100)
  reference: string;
  currency?: string;
  callback_url?: string;
  channels?: ("mobile_money" | "card" | "bank_transfer")[];
  metadata?: {
    bookingId?: string;
    truckEntryId?: string;
    lodgingId?: string;
    branchId?: string;
    custom_fields?: Array<{
      display_name: string;
      variable_name: string;
      value: string;
    }>;
  };
}

export interface PaystackResponse<T> {
  status: boolean;
  message: string;
  data: T;
}

export interface PaystackInitializeData {
  authorization_url: string;
  access_code: string;
  reference: string;
}

export interface PaystackVerifyData {
  id: number;
  status: "success" | "failed" | "abandoned" | "pending";
  reference: string;
  amount: number;
  currency: string;
  channel: string;
  paid_at: string;
  customer: {
    email: string;
    phone: string;
  };
  authorization: {
    authorization_code: string;
    card_type: string;
    last4: string;
    bank: string;
  };
  metadata: Record<string, unknown>;
}

export interface PaystackChargeParams {
  email: string;
  amount: number;
  mobile_money: {
    phone: string;
    provider: "mtn" | "vod" | "tgo"; // MTN, Vodafone, AirtelTigo
  };
  reference: string;
  currency?: string;
  metadata?: Record<string, unknown>;
}

export interface PaystackChargeData {
  reference: string;
  status: "send_otp" | "pending" | "success" | "failed";
  display_text: string;
}

/**
 * Check if Paystack is configured
 */
export function isPaystackConfigured(): boolean {
  return !!PAYSTACK_SECRET_KEY;
}

/**
 * Initialize a payment transaction
 * Returns a URL for the customer to complete payment
 */
export async function initializePayment(
  params: PaystackInitializeParams
): Promise<{ success: boolean; data?: PaystackInitializeData; error?: string }> {
  if (!PAYSTACK_SECRET_KEY) {
    console.error("[Paystack] Secret key not configured");
    return { success: false, error: "Payment gateway not configured" };
  }

  try {
    const response = await fetch(`${PAYSTACK_API_URL}/transaction/initialize`, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${PAYSTACK_SECRET_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        email: params.email,
        amount: params.amount,
        reference: params.reference,
        currency: params.currency || "GHS",
        callback_url: params.callback_url,
        channels: params.channels || ["mobile_money", "card"],
        metadata: params.metadata,
      }),
    });

    const result: PaystackResponse<PaystackInitializeData> = await response.json();

    if (!result.status) {
      console.error("[Paystack] Initialize failed:", result.message);
      return { success: false, error: result.message };
    }

    console.log("[Paystack] Payment initialized:", result.data.reference);
    return { success: true, data: result.data };
  } catch (error) {
    console.error("[Paystack] Initialize error:", error);
    return { success: false, error: "Failed to initialize payment" };
  }
}

/**
 * Charge Mobile Money directly (no redirect)
 * Customer receives a prompt on their phone
 */
export async function chargeMobileMoney(
  params: PaystackChargeParams
): Promise<{ success: boolean; data?: PaystackChargeData; error?: string }> {
  if (!PAYSTACK_SECRET_KEY) {
    return { success: false, error: "Payment gateway not configured" };
  }

  try {
    const response = await fetch(`${PAYSTACK_API_URL}/charge`, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${PAYSTACK_SECRET_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        email: params.email,
        amount: params.amount,
        currency: params.currency || "GHS",
        reference: params.reference,
        mobile_money: params.mobile_money,
        metadata: params.metadata,
      }),
    });

    const result: PaystackResponse<PaystackChargeData> = await response.json();

    if (!result.status) {
      console.error("[Paystack] Charge failed:", result.message);
      return { success: false, error: result.message };
    }

    console.log("[Paystack] MoMo charge initiated:", result.data.reference);
    return { success: true, data: result.data };
  } catch (error) {
    console.error("[Paystack] Charge error:", error);
    return { success: false, error: "Failed to initiate payment" };
  }
}

/**
 * Verify a payment transaction
 */
export async function verifyPayment(
  reference: string
): Promise<{ success: boolean; data?: PaystackVerifyData; error?: string }> {
  if (!PAYSTACK_SECRET_KEY) {
    return { success: false, error: "Payment gateway not configured" };
  }

  try {
    const response = await fetch(
      `${PAYSTACK_API_URL}/transaction/verify/${reference}`,
      {
        method: "GET",
        headers: {
          "Authorization": `Bearer ${PAYSTACK_SECRET_KEY}`,
        },
      }
    );

    const result: PaystackResponse<PaystackVerifyData> = await response.json();

    if (!result.status) {
      console.error("[Paystack] Verify failed:", result.message);
      return { success: false, error: result.message };
    }

    return { success: true, data: result.data };
  } catch (error) {
    console.error("[Paystack] Verify error:", error);
    return { success: false, error: "Failed to verify payment" };
  }
}

/**
 * Get mobile money provider code for Paystack
 */
export function getMoMoProvider(
  network: "MTN" | "VODAFONE" | "AIRTELTIGO"
): "mtn" | "vod" | "tgo" {
  switch (network) {
    case "MTN":
      return "mtn";
    case "VODAFONE":
      return "vod";
    case "AIRTELTIGO":
      return "tgo";
  }
}

/**
 * Format phone number for Paystack (requires country code)
 */
export function formatPhoneForPaystack(phone: string): string {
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
 * Convert amount to pesewas (Paystack uses smallest currency unit)
 */
export function toPesewas(amount: number): number {
  return Math.round(amount * 100);
}

/**
 * Convert pesewas to GHS
 */
export function toGHS(pesewas: number): number {
  return pesewas / 100;
}

/**
 * Verify Paystack webhook signature
 */
export async function verifyWebhookSignature(
  payload: string,
  signature: string
): Promise<boolean> {
  if (!PAYSTACK_SECRET_KEY) return false;
  
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(PAYSTACK_SECRET_KEY),
    { name: "HMAC", hash: "SHA-512" },
    false,
    ["sign"]
  );
  
  const signatureBuffer = await crypto.subtle.sign(
    "HMAC",
    key,
    encoder.encode(payload)
  );
  
  const hash = Array.from(new Uint8Array(signatureBuffer))
    .map(b => b.toString(16).padStart(2, "0"))
    .join("");
  
  return hash === signature;
}

/**
 * Get Paystack public key for frontend
 */
export function getPublicKey(): string | null {
  return PAYSTACK_PUBLIC_KEY || null;
}
