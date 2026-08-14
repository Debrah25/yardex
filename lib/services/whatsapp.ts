/**
 * WhatsApp Service using wasenderapi
 * Handles sending WhatsApp messages for notifications and booking bot
 * Integrated with queue and rate limiting for concurrent conversations
 */

import { db } from "@/lib/db";
import {
  getMessageQueue,
  getRateLimiter,
  MessagePriority,
  type QueuedMessage,
} from "./whatsapp-queue";

const WASENDER_API_URL = process.env.WASENDER_API_URL || "https://api.wasenderapi.com/v1";
const WASENDER_API_KEY = process.env.WASENDER_API_KEY;

export interface SendWhatsAppOptions {
  to: string;
  message: string;
  mediaUrl?: string;
  priority?: MessagePriority;
  conversationId?: string;
  immediate?: boolean; // Skip queue for urgent messages
}

export interface WasenderResponse {
  success: boolean;
  messageId?: string;
  error?: string;
  queued?: boolean;
  queueId?: string;
}

/**
 * Format phone number to international format
 */
function formatPhoneNumber(phone: string): string {
  let cleaned = phone.replace(/\D/g, "");
  
  if (cleaned.startsWith("0")) {
    cleaned = "233" + cleaned.substring(1);
  }
  
  if (!cleaned.startsWith("233")) {
    cleaned = "233" + cleaned;
  }
  
  return cleaned;
}

/**
 * Send a WhatsApp message via wasenderapi
 * Uses queue and rate limiting for optimal delivery
 */
export async function sendWhatsApp(options: SendWhatsAppOptions): Promise<WasenderResponse> {
  if (!WASENDER_API_KEY) {
    console.error("[WhatsApp] WASENDER_API_KEY is not configured");
    return { success: false, error: "WhatsApp API not configured" };
  }

  const formattedPhone = formatPhoneNumber(options.to);

  // For immediate/urgent messages, send directly with rate limit check
  if (options.immediate) {
    return sendWhatsAppDirect(formattedPhone, options.message, options.mediaUrl);
  }

  // Queue the message for rate-limited delivery
  try {
    const queue = getMessageQueue();
    
    // Set up processor if not already done
    initializeQueueProcessor();

    const queueId = queue.enqueue({
      to: formattedPhone,
      message: options.message,
      mediaUrl: options.mediaUrl,
      priority: options.priority || MessagePriority.NORMAL,
      conversationId: options.conversationId,
    });

    console.log(`[WhatsApp] Message queued: ${queueId} to ${formattedPhone}`);
    return { success: true, queued: true, queueId };
  } catch (error) {
    console.error("[WhatsApp] Failed to queue message:", error);
    // Fallback to direct send
    return sendWhatsAppDirect(formattedPhone, options.message, options.mediaUrl);
  }
}

/**
 * Send WhatsApp message directly (bypassing queue)
 * Used for immediate messages and as queue processor
 */
export async function sendWhatsAppDirect(
  to: string,
  message: string,
  mediaUrl?: string
): Promise<WasenderResponse & { headers?: Headers; retryAfter?: number }> {
  try {
    console.log("[WhatsApp] Sending message to:", to);
    
    const response = await fetch(`${WASENDER_API_URL}/messages`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${WASENDER_API_KEY}`,
      },
      body: JSON.stringify({
        to,
        type: mediaUrl ? "media" : "text",
        text: message,
        mediaUrl,
      }),
    });

    const data = await response.json();

    // Handle rate limiting
    if (response.status === 429) {
      const retryAfter = data.retry_after || 60;
      console.warn(`[WhatsApp] Rate limited. Retry after ${retryAfter}s`);
      return { 
        success: false, 
        error: "Rate limited", 
        headers: response.headers,
        retryAfter,
      };
    }

    if (!response.ok) {
      console.error("[WhatsApp] API error:", data);
      return { success: false, error: data.message || "Failed to send message", headers: response.headers };
    }

    // Update rate limiter with response headers
    getRateLimiter().updateFromHeaders(response.headers);

    console.log("[WhatsApp] Message sent successfully:", data.messageId);
    return { success: true, messageId: data.messageId, headers: response.headers };
  } catch (error) {
    console.error("[WhatsApp] Failed to send message:", error);
    return { success: false, error: "Network error" };
  }
}

// Track if processor is initialized
let processorInitialized = false;

/**
 * Initialize the queue processor
 */
function initializeQueueProcessor(): void {
  if (processorInitialized) return;
  
  const queue = getMessageQueue();
  
  queue.setProcessor(async (msg: QueuedMessage) => {
    const result = await sendWhatsAppDirect(msg.to, msg.message, msg.mediaUrl);
    return {
      success: result.success,
      headers: result.headers,
      retryAfter: result.retryAfter,
    };
  });

  processorInitialized = true;
  console.log("[WhatsApp] Queue processor initialized");
}

/**
 * Send booking confirmation via WhatsApp
 */
export async function sendBookingConfirmation(
  phone: string,
  reference: string,
  driverName: string,
  branchName: string,
  serviceType: string,
  checkInDate: Date,
  estimatedCost: number
): Promise<WasenderResponse> {
  const message = `✅ Booking Confirmed!

Hello ${driverName},

Your booking at ${branchName} has been confirmed.

📋 Details:
• Reference: ${reference}
• Service: ${serviceType}
• Check-in: ${checkInDate.toLocaleDateString()} ${checkInDate.toLocaleTimeString()}
• Amount: GHS ${estimatedCost.toFixed(2)}

Present this reference at the gate.

Thank you for choosing The Cannaland Terminal!`;

  return sendWhatsApp({ to: phone, message });
}

/**
 * Send entry confirmation via WhatsApp
 */
export async function sendEntryConfirmation(
  phone: string,
  ticketId: string,
  plateNumber: string,
  branchName: string,
  parkingSpot: string | null,
  expectedExit: Date
): Promise<WasenderResponse> {
  const message = `🚛 Entry Confirmed!

Your truck has entered ${branchName}.

📋 Details:
• Ticket: ${ticketId}
• Plate: ${plateNumber}
${parkingSpot ? `• Spot: ${parkingSpot}` : ""}
• Expected Exit: ${expectedExit.toLocaleDateString()} ${expectedExit.toLocaleTimeString()}

Please ensure timely exit to avoid overstay charges.`;

  return sendWhatsApp({ to: phone, message });
}

/**
 * Send expiry reminder via WhatsApp
 */
export async function sendExpiryReminder(
  phone: string,
  ticketId: string,
  plateNumber: string,
  expiresAt: Date
): Promise<WasenderResponse> {
  const message = `⚠️ Parking Expiring Soon!

Your parking for ${plateNumber} (Ticket: ${ticketId}) expires at ${expiresAt.toLocaleTimeString()}.

Please exit or extend your parking to avoid overstay charges.`;

  return sendWhatsApp({ to: phone, message });
}

/**
 * Send overstay alert via WhatsApp
 */
export async function sendOverstayAlert(
  phone: string,
  ticketId: string,
  plateNumber: string,
  overstayMinutes: number,
  additionalCharge: number
): Promise<WasenderResponse> {
  const hours = Math.floor(overstayMinutes / 60);
  const mins = overstayMinutes % 60;
  
  const message = `🚨 Overstay Alert!

Your truck ${plateNumber} (Ticket: ${ticketId}) has overstayed by ${hours}h ${mins}m.

Additional Charge: GHS ${additionalCharge.toFixed(2)}

Please exit immediately or pay the additional charges.`;

  return sendWhatsApp({ to: phone, message });
}

/**
 * Send payment receipt via WhatsApp
 */
export async function sendPaymentReceipt(
  phone: string,
  receiptNumber: string,
  amount: number,
  paymentMethod: string,
  reference: string
): Promise<WasenderResponse> {
  const message = `✅ Payment Received!

Receipt: ${receiptNumber}
Amount: GHS ${amount.toFixed(2)}
Method: ${paymentMethod}
Reference: ${reference}

Thank you for your payment!`;

  return sendWhatsApp({ to: phone, message });
}

/**
 * Log WhatsApp message to database
 */
export async function logWhatsAppMessage(
  conversationId: string,
  direction: "INBOUND" | "OUTBOUND",
  message: string,
  externalId?: string
): Promise<void> {
  try {
    await db.whatsAppChatLog.create({
      data: {
        conversationId,
        direction,
        message,
        externalId,
      },
    });
  } catch (error) {
    console.error("[WhatsApp] Failed to log message:", error);
  }
}
