import { NextResponse } from "next/server";
import { getSession } from "@/lib/rbac";
import { disconnectSession, getAccessToken } from "@/lib/wasender";

export async function POST() {
  try {
    const session = await getSession();
    if (!session || session.user.role !== "SUPER_ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (!getAccessToken()) {
      return NextResponse.json({
        error: "WaSenderAPI not configured",
        status: "disconnected",
      });
    }

    const success = await disconnectSession();

    if (!success) {
      return NextResponse.json({
        error: "Failed to disconnect from WaSenderAPI",
        status: "disconnected",
      });
    }

    return NextResponse.json({
      success: true,
      message: "WhatsApp disconnected",
      status: "disconnected",
    });
  } catch (error) {
    console.error("[WhatsApp Disconnect] Error:", error);
    return NextResponse.json({ error: "Failed to disconnect" }, { status: 500 });
  }
}
