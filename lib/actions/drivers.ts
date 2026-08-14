"use server";

import { db } from "@/lib/db";
import { requireAuth, getBranchFilter } from "@/lib/rbac";
import { createAuditLog } from "@/lib/services/audit";
import { revalidatePath } from "next/cache";
import type { ActionResult } from "@/lib/types";
import { DEFAULT_PAGE_SIZE } from "@/lib/constants";

interface GetDriversParams {
  page?: number;
  search?: string;
  blacklisted?: boolean;
}

export async function getDrivers(params: GetDriversParams = {}) {
  const { user } = await requireAuth();
  const branchFilter = getBranchFilter(user);
  const page = params.page || 1;
  const take = DEFAULT_PAGE_SIZE;
  const skip = (page - 1) * take;

  const where = {
    ...(branchFilter.branchId ? { branchId: branchFilter.branchId } : {}),
    ...(params.blacklisted !== undefined ? { isBlacklisted: params.blacklisted } : {}),
    ...(params.search
      ? {
          OR: [
            { name: { contains: params.search, mode: "insensitive" as const } },
            { phone: { contains: params.search } },
            { company: { contains: params.search, mode: "insensitive" as const } },
          ],
        }
      : {}),
    deletedAt: null,
  };

  const [data, total] = await Promise.all([
    db.driver.findMany({
      where,
      include: {
        branch: { select: { id: true, name: true } },
        _count: {
          select: {
            bookings: true,
            truckEntries: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
      take,
      skip,
    }),
    db.driver.count({ where }),
  ]);

  return {
    data,
    pagination: {
      page,
      totalPages: Math.ceil(total / take),
      total,
      hasMore: skip + data.length < total,
    },
  };
}

interface CreateDriverInput {
  branchId: string;
  name: string;
  phone: string;
  email?: string;
  licenseNumber?: string;
  company?: string;
}

export async function createDriver(input: CreateDriverInput): Promise<ActionResult<{ id: string }>> {
  try {
    const { user } = await requireAuth();

    const driver = await db.driver.create({
      data: {
        branchId: input.branchId,
        name: input.name,
        phone: input.phone,
        email: input.email,
        licenseNumber: input.licenseNumber,
        company: input.company,
      },
    });

    await createAuditLog({
      action: "CREATE",
      entityType: "Driver",
      entityId: driver.id,
      userId: user.id,
      branchId: input.branchId,
      newData: { name: driver.name, phone: driver.phone },
    });

    revalidatePath("/dashboard/drivers");

    return {
      success: true,
      data: { id: driver.id },
      message: "Driver created successfully",
    };
  } catch (error) {
    console.error("[Drivers] Create error:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to create driver",
    };
  }
}

export async function updateDriver(
  id: string,
  input: Partial<CreateDriverInput>
): Promise<ActionResult> {
  try {
    const { user } = await requireAuth();

    const oldDriver = await db.driver.findUnique({ where: { id } });
    if (!oldDriver) {
      return { success: false, error: "Driver not found" };
    }

    await db.driver.update({
      where: { id },
      data: input,
    });

    await createAuditLog({
      action: "UPDATE",
      entityType: "Driver",
      entityId: id,
      userId: user.id,
      branchId: oldDriver.branchId,
      oldData: oldDriver as unknown as Record<string, unknown>,
      newData: input as unknown as Record<string, unknown>,
    });

    revalidatePath("/dashboard/drivers");

    return { success: true, message: "Driver updated successfully" };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to update driver",
    };
  }
}

export async function toggleBlacklist(
  id: string,
  reason?: string
): Promise<ActionResult> {
  try {
    const { user } = await requireAuth();

    const driver = await db.driver.findUnique({ where: { id } });
    if (!driver) {
      return { success: false, error: "Driver not found" };
    }

    const isBlacklisted = !driver.isBlacklisted;

    await db.driver.update({
      where: { id },
      data: {
        isBlacklisted,
        blacklistReason: isBlacklisted ? reason : null,
      },
    });

    await createAuditLog({
      action: "UPDATE",
      entityType: "Driver",
      entityId: id,
      userId: user.id,
      branchId: driver.branchId,
      oldData: { isBlacklisted: driver.isBlacklisted },
      newData: { isBlacklisted, blacklistReason: reason },
    });

    revalidatePath("/dashboard/drivers");

    return {
      success: true,
      message: isBlacklisted ? "Driver blacklisted" : "Driver removed from blacklist",
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to update driver",
    };
  }
}

export async function getDriverStats() {
  const { user } = await requireAuth();
  const branchFilter = getBranchFilter(user);

  const where = branchFilter.branchId ? { branchId: branchFilter.branchId } : {};

  const [total, blacklisted, topDrivers] = await Promise.all([
    db.driver.count({ where: { ...where, deletedAt: null } }),
    db.driver.count({ where: { ...where, isBlacklisted: true, deletedAt: null } }),
    db.driver.findMany({
      where: { ...where, deletedAt: null },
      orderBy: { totalVisits: "desc" },
      take: 5,
      select: {
        id: true,
        name: true,
        phone: true,
        totalVisits: true,
        loyaltyPoints: true,
      },
    }),
  ]);

  return { total, blacklisted, topDrivers };
}
