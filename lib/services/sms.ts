/**
 * SMS Service using mNotify
 * Handles sending SMS notifications
 */

const MNOTIFY_API_URL = process.env.MNOTIFY_API_URL || "https://api.mnotify.com/api/sms/quick";
const MNOTIFY_API_KEY = process.env.MNOTIFY_API_KEY;
const SMS_SENDER_ID = process.env.SMS_SENDER_ID || "CANNALAND";

export interface SendSMSOptions {
  to: string;
  message: string;
  senderId?: string;
}

export interface MNotifyResponse {
  success: boolean;
  messageId?: string;
  error?: string;
  balance?: number;
}

/**
 * Format phone number for mNotify
 */
function formatPhoneNumber(phone: string): string {
  let cleaned = phone.replace(/\D/g, "");
  
  if (cleaned.startsWith("233")) {
    cleaned = "0" + cleaned.substring(3);
  }
  
  if (!cleaned.startsWith("0") && cleaned.length === 9) {
    cleaned = "0" + cleaned;
  }
  
  return cleaned;
}

/**
 * Send SMS via mNotify
 */
export async function sendSMS(options: SendSMSOptions): Promise<MNotifyResponse> {
  if (!MNOTIFY_API_KEY) {
    console.error("[SMS] MNOTIFY_API_KEY is not configured");
    return { success: false, error: "SMS API not configured" };
  }

  try {
    const formattedPhone = formatPhoneNumber(options.to);
    const senderId = options.senderId || SMS_SENDER_ID;
    
    console.log("[SMS] Sending message to:", formattedPhone);
    
    const payload = {
      key: MNOTIFY_API_KEY,
      recipient: [formattedPhone], // mNotify expects an array
      sender: senderId,
      message: options.message,
    };

    const response = await fetch(MNOTIFY_API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    // Log response status for debugging
    if (!response.ok) {
      console.error("[SMS] HTTP error:", response.status, response.statusText);
      const text = await response.text();
      console.error("[SMS] Response body:", text);
      return { success: false, error: `HTTP ${response.status}: ${response.statusText}` };
    }

    const data = await response.json();
    console.log("[SMS] API response:", JSON.stringify(data));

    // mNotify quick API returns JSON response
    // { code: "1000", message: "Message sent successfully" }
    if (data.code === "1000" || data.code === 1000) {
      console.log("[SMS] Message sent successfully");
      return { success: true, messageId: data.message_id || Date.now().toString() };
    }

    const errorMessages: Record<string, string> = {
      "1002": "Invalid API key",
      "1003": "Invalid recipient",
      "1004": "Invalid sender ID",
      "1005": "Invalid message",
      "1006": "Insufficient balance",
      "1007": "Message too long",
      "1008": "Invalid schedule date",
    };

    const error = errorMessages[data.code] || data.message || `Unknown error (code: ${data.code}, response: ${JSON.stringify(data)})`;
    console.error("[SMS] API error:", error);
    return { success: false, error };
  } catch (error) {
    console.error("[SMS] Failed to send message:", error);
    return { success: false, error: "Network error" };
  }
}

/**
 * Send booking confirmation SMS
 */
export async function sendBookingConfirmationSMS(
  phone: string,
  reference: string,
  branchName: string,
  checkInDate: Date
): Promise<MNotifyResponse> {
  const message = `CANNALAND: Booking ${reference} confirmed at ${branchName}. Check-in: ${checkInDate.toLocaleDateString()}. Present this ref at gate.`;

  return sendSMS({ to: phone, message });
}

/**
 * Send entry confirmation SMS
 */
export async function sendEntryConfirmationSMS(
  phone: string,
  ticketId: string,
  expectedExit: Date
): Promise<MNotifyResponse> {
  const message = `CANNALAND: Entry confirmed. Ticket: ${ticketId}. Expected exit: ${expectedExit.toLocaleTimeString()}. Avoid overstay charges.`;

  return sendSMS({ to: phone, message });
}

/**
 * Send expiry reminder SMS
 */
export async function sendExpiryReminderSMS(
  phone: string,
  ticketId: string,
  expiresAt: Date
): Promise<MNotifyResponse> {
  const message = `CANNALAND: Your parking (${ticketId}) expires at ${expiresAt.toLocaleTimeString()}. Exit or extend to avoid charges.`;

  return sendSMS({ to: phone, message });
}

/**
 * Send overstay alert SMS
 */
export async function sendOverstayAlertSMS(
  phone: string,
  ticketId: string,
  additionalCharge: number
): Promise<MNotifyResponse> {
  const message = `CANNALAND: OVERSTAY! Ticket ${ticketId} has additional charge of GHS ${additionalCharge.toFixed(2)}. Exit immediately.`;

  return sendSMS({ to: phone, message });
}

/**
 * Send payment receipt SMS
 */
export async function sendPaymentReceiptSMS(
  phone: string,
  receiptNumber: string,
  amount: number
): Promise<MNotifyResponse> {
  const message = `CANNALAND: Payment of GHS ${amount.toFixed(2)} received. Receipt: ${receiptNumber}. Thank you!`;

  return sendSMS({ to: phone, message });
}

/**
 * Check SMS balance
 */
export async function checkSMSBalance(): Promise<number | null> {
  if (!MNOTIFY_API_KEY) {
    return null;
  }

  try {
    const response = await fetch("https://api.mnotify.com/api/balance/sms", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        key: MNOTIFY_API_KEY,
      }),
    });

    const data = await response.json();
    
    if (data.code === "1000" || data.code === 1000) {
      return parseFloat(data.balance) || null;
    }
    
    return null;
  } catch (error) {
    console.error("[SMS] Failed to check balance:", error);
    return null;
  }
}
