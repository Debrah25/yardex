import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSession } from "@/lib/rbac";

export async function GET(request: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status");
    const search = searchParams.get("search");
    const dateFrom = searchParams.get("dateFrom");
    const dateTo = searchParams.get("dateTo");

    const where: any = {};

    // Branch access control
    if (session.user.role !== "SUPER_ADMIN" && session.user.branchId) {
      where.branchId = session.user.branchId;
    }

    // Status filter
    if (status && status !== "all") {
      where.status = status;
    }

    // Search filter
    if (search) {
      where.OR = [
        { plateNumber: { contains: search, mode: "insensitive" } },
        { driverPhone: { contains: search, mode: "insensitive" } },
        { reference: { contains: search, mode: "insensitive" } },
      ];
    }

    // Date range filter
    if (dateFrom || dateTo) {
      where.checkInDate = {};
      if (dateFrom) {
        where.checkInDate.gte = new Date(dateFrom);
      }
      if (dateTo) {
        where.checkInDate.lte = new Date(dateTo);
      }
    }

    const count = await db.booking.count({ where });

    return NextResponse.json({ count });
  } catch (error) {
    console.error("Error counting bookings:", error);
    return NextResponse.json(
      { error: "Failed to count bookings" },
      { status: 500 }
    );
  }
}
