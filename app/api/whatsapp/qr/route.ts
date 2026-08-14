import { NextResponse } from "next/server";
import { getSession } from "@/lib/rbac";
import QRCode from "qrcode";
import { connectSession, getQRCode as getWasenderQR, getAccessToken, getExistingSession } from "@/lib/wasender";

export async function POST(request: Request) {
  try {
    const session = await getSession();
    if (!session || session.user.role !== "SUPER_ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (!getAccessToken()) {
      return NextResponse.json({
        error: "WASENDER_PERSONAL_ACCESS_TOKEN not configured. Add it to your .env file.",
        status: "disconnected",
      });
    }

    // Check if we need a phone number (no existing session)
    const existingSession = await getExistingSession();
    let phoneNumber: string | undefined;
    
    if (!existingSession) {
      // Parse request body for phone number
      const body = await request.json().catch(() => ({}));
      phoneNumber = body.phoneNumber;
      
      if (!phoneNumber) {
        return NextResponse.json({
          error: "Phone number is required to create a new WhatsApp session",
          requiresPhone: true,
          status: "disconnected",
        });
      }
    }

    // Connect session and get QR code
    const result = await connectSession(phoneNumber);
    
    // If we get a QR code, convert it to image
    if (result.qrCode) {
      const qrImageDataUrl = await QRCode.toDataURL(result.qrCode, {
        width: 256,
        margin: 2,
      });
      
      return NextResponse.json({
        qrCode: qrImageDataUrl,
        status: "need_scan",
      });
    }
    
    // If already connected
    if (result.status === "connected") {
      return NextResponse.json({
        status: "connected",
      });
    }

    // Try getting QR code directly if status is need_scan
    if (result.status === "need_scan" || result.status === "NEED_SCAN") {
      const qrString = await getWasenderQR();
      if (qrString) {
        const qrImageDataUrl = await QRCode.toDataURL(qrString, {
          width: 256,
          margin: 2,
        });
        
        return NextResponse.json({
          qrCode: qrImageDataUrl,
          status: "need_scan",
        });
      }
    }

    return NextResponse.json({
      status: result.status || "disconnected",
      message: "Connection initiated",
    });
  } catch (error) {
    console.error("[WhatsApp QR] Error:", error);
    return NextResponse.json({ 
      error: error instanceof Error ? error.message : "Failed to generate QR code",
      status: "disconnected",
    }, { status: 500 });
  }
}
