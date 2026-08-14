import { NextResponse } from "next/server";
import { getSession } from "@/lib/rbac";
import { deleteSession, getAccessToken } from "@/lib/wasender";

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

    const success = await deleteSession();

    if (!success) {
      return NextResponse.json({
        error: "Failed to delete session from WaSenderAPI",
        status: "disconnected",
      });
    }

    return NextResponse.json({
      success: true,
      message: "WhatsApp session deleted",
      status: "disconnected",
    });
  } catch (error) {
    console.error("[WhatsApp Delete] Error:", error);
    return NextResponse.json({ 
      error: error instanceof Error ? error.message : "Failed to delete session",
      status: "disconnected",
    }, { status: 500 });
  }
}
