import { NextResponse } from "next/server";
import { getSession } from "@/lib/rbac";
import { getSessionStatus, getAccessToken } from "@/lib/wasender";

export async function GET() {
  try {
    const session = await getSession();
    if (!session || session.user.role !== "SUPER_ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (!getAccessToken()) {
      return NextResponse.json({
        status: "disconnected",
        error: "WASENDER_PERSONAL_ACCESS_TOKEN not configured",
      });
    }

    const { status, phoneNumber, hasSession } = await getSessionStatus();
    
    // Map WaSenderAPI statuses to our UI statuses
    let uiStatus: "disconnected" | "connecting" | "connected" = "disconnected";
    
    switch (status) {
      case "connected":
        uiStatus = "connected";
        break;
      case "connecting":
      case "need_scan":
      case "NEED_SCAN":
        uiStatus = "connecting";
        break;
      case "disconnected":
      case "DISCONNECTED":
      case "logged_out":
      case "expired":
      default:
        uiStatus = "disconnected";
        break;
    }

    return NextResponse.json({
      status: uiStatus,
      rawStatus: status,
      phoneNumber: phoneNumber || null,
      hasSession: hasSession || false,
    });
  } catch (error) {
    console.error("[WhatsApp Status] Error:", error);
    return NextResponse.json({ 
      status: "disconnected",
      error: error instanceof Error ? error.message : "Failed to get status" 
    }, { status: 500 });
  }
}
