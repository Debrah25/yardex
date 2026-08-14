import { NextRequest, NextResponse } from "next/server";
import { processWhatsAppMessage } from "@/lib/actions/whatsapp-bot";

const WASENDER_WEBHOOK_SECRET = process.env.WASENDER_WEBHOOK_SECRET;

/**
 * WhatsApp Webhook Handler
 * Receives incoming messages from wasenderapi
 */
export async function POST(request: NextRequest) {
  try {
    // Verify webhook signature if secret is configured
    if (WASENDER_WEBHOOK_SECRET) {
      const signature = request.headers.get("x-webhook-signature");
      if (!signature || signature !== WASENDER_WEBHOOK_SECRET) {
        console.error("[WhatsApp Webhook] Invalid signature");
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
      }
    }

    const body = await request.json();
    console.log("[WhatsApp Webhook] Received:", JSON.stringify(body));

    // Handle different webhook event types from wasenderapi
    const eventType = body.type || body.event;
    
    if (eventType === "message" || eventType === "text") {
      const message = {
        from: body.from || body.sender || body.phone,
        message: body.message || body.text || body.body,
        messageId: body.messageId || body.id || "",
        timestamp: body.timestamp || new Date().toISOString(),
      };

      if (!message.from || !message.message) {
        console.error("[WhatsApp Webhook] Missing required fields");
        return NextResponse.json({ error: "Bad request" }, { status: 400 });
      }

      const result = await processWhatsAppMessage(message);
      
      return NextResponse.json({
        success: result.success,
        response: result.response,
        queued: result.queued,
      });
    }

    // Handle status updates (delivery reports, read receipts)
    if (eventType === "status" || eventType === "delivery") {
      console.log("[WhatsApp Webhook] Status update:", body.status);
      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ success: true, message: "Event ignored" });
  } catch (error) {
    console.error("[WhatsApp Webhook] Error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

/**
 * Webhook verification for setup
 */
export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const challenge = searchParams.get("challenge") || searchParams.get("hub.challenge");
  
  if (challenge) {
    return new NextResponse(challenge, { status: 200 });
  }

  return NextResponse.json({ status: "WhatsApp webhook active" });
}
