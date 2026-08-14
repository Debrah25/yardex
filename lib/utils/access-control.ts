import type { UserRole } from "@/lib/generated/prisma/client";
import { ROLE_PERMISSIONS } from "@/lib/constants";

export function hasPermission(
  role: UserRole,
  permission: keyof typeof ROLE_PERMISSIONS.SUPER_ADMIN
): boolean {
  return ROLE_PERMISSIONS[role]?.[permission] ?? false;
}

export function canAccessBranch(
  user: { role: UserRole; branchId: string | null },
  branchId: string
): boolean {
  if (user.role === "SUPER_ADMIN") {
    return true;
  }
  return user.branchId === branchId;
}

export function getBranchFilter(user: {
  role: UserRole;
  branchId: string | null;
}): { branchId?: string } {
  if (user.role === "SUPER_ADMIN") {
    return {};
  }
  return { branchId: user.branchId || undefined };
}

export function computeParkingCharge(
  parkingRate: number,
  parkingRateType: "PER_HOUR" | "PER_DAY",
  durationHours: number
): number {
  if (parkingRateType === "PER_DAY") {
    const days = Math.ceil(durationHours / 24);
    return parkingRate * days;
  }
  return parkingRate * durationHours;
}
