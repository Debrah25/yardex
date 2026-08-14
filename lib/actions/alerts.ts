"use server";

import { db } from "@/lib/db";
import { requireAuth, getBranchFilter } from "@/lib/rbac";
import type { Alert } from "@/components/client/alerts-panel";

export async function getAlerts(): Promise<Alert[]> {
  const { user } = await requireAuth();
  const branchFilter = getBranchFilter(user);
  const alerts: Alert[] = [];

  const now = new Date();

  // Get overstayed trucks
  const overstayedTrucks = await db.truckEntry.findMany({
    where: {
      ...(branchFilter.branchId ? { branchId: branchFilter.branchId } : {}),
      status: "OVERSTAYED",
      exitTime: null,
    },
    include: {
      driver: { select: { name: true, phone: true } },
      branch: { select: { name: true } },
    },
    take: 10,
    orderBy: { entryTime: "asc" },
  });

  for (const truck of overstayedTrucks) {
    const hoursOverstayed = Math.floor(
      (now.getTime() - new Date(truck.entryTime).getTime()) / (1000 * 60 * 60)
    );

    alerts.push({
      id: `overstay-${truck.id}`,
      type: "overstay",
      severity: hoursOverstayed > 48 ? "critical" : "warning",
      title: "Truck Overstayed",
      message: `${truck.plateNumber} has overstayed by ${hoursOverstayed} hours`,
      timestamp: truck.entryTime,
      link: `/dashboard/trucks?search=${truck.plateNumber}`,
      linkText: "View truck",
      data: {
        plateNumber: truck.plateNumber,
        driverName: truck.driver?.name || "Unknown",
        hours: hoursOverstayed,
        branchName: truck.branch.name,
      },
    });
  }

  // Get pending payments (high amounts)
  const pendingPayments = await db.payment.findMany({
    where: {
      ...(branchFilter.branchId ? { branchId: branchFilter.branchId } : {}),
      status: "PENDING",
      amount: { gte: 100 }, // Alert for payments >= 100
    },
    include: {
      driver: { select: { name: true } },
      branch: { select: { name: true } },
      booking: { select: { reference: true } },
      truckEntry: { select: { plateNumber: true } },
    },
    take: 5,
    orderBy: { createdAt: "desc" },
  });

  for (const payment of pendingPayments) {
    alerts.push({
      id: `payment-${payment.id}`,
      type: "payment_due",
      severity: payment.amount >= 500 ? "critical" : "warning",
      title: "Payment Pending",
      message: `Payment of GHS ${payment.amount.toLocaleString()} pending`,
      timestamp: payment.createdAt,
      link: `/dashboard/payments?search=${payment.reference}`,
      linkText: "View payment",
      data: {
        plateNumber: payment.truckEntry?.plateNumber,
        driverName: payment.driver?.name || "Unknown",
        amount: payment.amount,
        branchName: payment.branch.name,
      },
    });
  }

  // Get branches at high capacity
  if (user.role === "SUPER_ADMIN") {
    const branches = await db.branch.findMany({
      where: { isActive: true },
      select: {
        id: true,
        name: true,
        parkingCapacity: true,
        _count: {
          select: {
            truckEntries: {
              where: { status: { in: ["ACTIVE", "OVERSTAYED"] }, exitTime: null },
            },
          },
        },
      },
    });

    for (const branch of branches) {
      const occupancyRate = (branch._count.truckEntries / branch.parkingCapacity) * 100;
      if (occupancyRate >= 90) {
        alerts.push({
          id: `capacity-${branch.id}`,
          type: "capacity",
          severity: occupancyRate >= 95 ? "critical" : "warning",
          title: "High Capacity",
          message: `${branch.name} is at ${Math.round(occupancyRate)}% parking capacity`,
          link: `/dashboard/branches`,
          linkText: "View branches",
          data: {
            branchName: branch.name,
          },
        });
      }
    }
  }

  // Get bookings checking in soon (within 2 hours)
  const twoHoursFromNow = new Date(now.getTime() + 2 * 60 * 60 * 1000);
  const upcomingBookings = await db.booking.findMany({
    where: {
      ...(branchFilter.branchId ? { branchId: branchFilter.branchId } : {}),
      status: "CONFIRMED",
      checkInDate: {
        gte: now,
        lte: twoHoursFromNow,
      },
    },
    include: {
      branch: { select: { name: true } },
    },
    take: 5,
    orderBy: { checkInDate: "asc" },
  });

  for (const booking of upcomingBookings) {
    const minutesUntil = Math.floor(
      (new Date(booking.checkInDate).getTime() - now.getTime()) / (1000 * 60)
    );

    alerts.push({
      id: `expiring-${booking.id}`,
      type: "expiring",
      severity: "info",
      title: "Booking Arriving Soon",
      message: `${booking.plateNumber} expected in ${minutesUntil} minutes`,
      timestamp: booking.checkInDate,
      link: `/dashboard/bookings?search=${booking.reference}`,
      linkText: "View booking",
      data: {
        plateNumber: booking.plateNumber,
        driverName: booking.driverName || "Unknown",
        branchName: booking.branch.name,
      },
    });
  }

  // Sort by severity (critical first) then by timestamp
  const severityOrder = { critical: 0, warning: 1, info: 2 };
  alerts.sort((a, b) => {
    const severityDiff = severityOrder[a.severity] - severityOrder[b.severity];
    if (severityDiff !== 0) return severityDiff;
    if (a.timestamp && b.timestamp) {
      return new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime();
    }
    return 0;
  });

  return alerts;
}

export async function getAlertCounts() {
  const { user } = await requireAuth();
  const branchFilter = getBranchFilter(user);

  const [overstayed, pendingPayments] = await Promise.all([
    db.truckEntry.count({
      where: {
        ...(branchFilter.branchId ? { branchId: branchFilter.branchId } : {}),
        status: "OVERSTAYED",
        exitTime: null,
      },
    }),
    db.payment.count({
      where: {
        ...(branchFilter.branchId ? { branchId: branchFilter.branchId } : {}),
        status: "PENDING",
      },
    }),
  ]);

  return {
    overstayed,
    pendingPayments,
    total: overstayed + pendingPayments,
  };
}
