"use server";

import { db } from "@/lib/db";
import bcrypt from "bcryptjs";
import { requireAuth, requireBranchManager } from "@/lib/rbac";
import { createAuditLog } from "@/lib/services/audit";
import { revalidatePath } from "next/cache";
import type { ActionResult } from "@/lib/types";
import type { UserRole } from "@/lib/generated/prisma/client";
import { DEFAULT_PAGE_SIZE } from "@/lib/constants";

interface GetUsersParams {
  page?: number;
  search?: string;
  role?: UserRole;
  branchId?: string;
}

export async function getUsers(params: GetUsersParams = {}) {
  const { user } = await requireAuth();
  // Branch filter applied in where clause below
  const page = params.page || 1;
  const take = DEFAULT_PAGE_SIZE;
  const skip = (page - 1) * take;

  // Branch managers can only see users from their branch
  const where = {
    ...(user.role === "BRANCH_MANAGER" && user.branchId 
      ? { branchId: user.branchId } 
      : {}),
    ...(params.branchId ? { branchId: params.branchId } : {}),
    ...(params.role ? { role: params.role } : {}),
    ...(params.search
      ? {
          OR: [
            { name: { contains: params.search, mode: "insensitive" as const } },
            { email: { contains: params.search, mode: "insensitive" as const } },
          ],
        }
      : {}),
  };

  const [data, total] = await Promise.all([
    db.user.findMany({
      where,
      include: {
        branch: { select: { id: true, name: true } },
      },
      orderBy: { createdAt: "desc" },
      take,
      skip,
    }),
    db.user.count({ where }),
  ]);

  return {
    data: data.map(u => ({
      id: u.id,
      name: u.name,
      email: u.email,
      phone: u.phone,
      role: u.role,
      isActive: u.isActive,
      branchId: u.branchId,
      branch: u.branch,
      createdAt: u.createdAt,
    })),
    pagination: {
      page,
      totalPages: Math.ceil(total / take),
      total,
      hasMore: skip + data.length < total,
    },
  };
}

interface CreateUserInput {
  name: string;
  email: string;
  password: string;
  phone?: string;
  role: UserRole;
  branchId?: string;
}

export async function createUser(input: CreateUserInput): Promise<ActionResult<{ id: string }>> {
  try {
    const { user } = await requireBranchManager();

    // Validate role permissions
    if (user.role === "BRANCH_MANAGER") {
      // Branch managers can only create GATE_OFFICER and ACCOUNTANT
      if (!["GATE_OFFICER", "ACCOUNTANT"].includes(input.role)) {
        return { success: false, error: "You can only create Gate Officers and Accountants" };
      }
      // Branch managers can only assign to their own branch
      if (input.branchId && input.branchId !== user.branchId) {
        return { success: false, error: "You can only assign users to your branch" };
      }
      // Default to manager's branch
      input.branchId = user.branchId || undefined;
    }

    // Check if email already exists
    const existingUser = await db.user.findUnique({
      where: { email: input.email },
    });

    if (existingUser) {
      return { success: false, error: "A user with this email already exists" };
    }

    // Hash password and create user
    const hashedPassword = await bcrypt.hash(input.password, 10);
    
    const newUser = await db.user.create({
      data: {
        name: input.name,
        email: input.email,
        phone: input.phone,
        role: input.role,
        branchId: input.branchId,
        isActive: true,
        emailVerified: true,
      },
    });

    // Create account entry for credential-based login
    await db.account.create({
      data: {
        userId: newUser.id,
        accountId: newUser.id,
        providerId: "credential",
        password: hashedPassword,
      },
    });

    await createAuditLog({
      action: "CREATE",
      entityType: "User",
      entityId: newUser.id,
      userId: user.id,
      branchId: input.branchId,
      newData: { name: newUser.name, email: newUser.email, role: input.role },
    });

    revalidatePath("/dashboard/users");

    return {
      success: true,
      data: { id: newUser.id },
      message: "User created successfully",
    };
  } catch (error) {
    console.error("[Users] Create error:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to create user",
    };
  }
}

export async function updateUser(
  id: string,
  input: Partial<Omit<CreateUserInput, "password">> & { password?: string }
): Promise<ActionResult> {
  try {
    const { user } = await requireBranchManager();

    const targetUser = await db.user.findUnique({ where: { id } });
    if (!targetUser) {
      return { success: false, error: "User not found" };
    }

    // Branch managers can only update users in their branch
    if (user.role === "BRANCH_MANAGER") {
      if (targetUser.branchId !== user.branchId) {
        return { success: false, error: "Unauthorized" };
      }
      // Can't change role to higher than allowed
      if (input.role && !["GATE_OFFICER", "ACCOUNTANT"].includes(input.role)) {
        return { success: false, error: "Invalid role" };
      }
    }

    // Can't edit super admins unless you are one
    if (targetUser.role === "SUPER_ADMIN" && user.role !== "SUPER_ADMIN") {
      return { success: false, error: "Cannot modify super admin" };
    }

    const updateData: Partial<{ name: string; email: string; phone: string | null; role: UserRole; branchId: string | null }> = {};
    if (input.name) updateData.name = input.name;
    if (input.email) updateData.email = input.email;
    if (input.phone !== undefined) updateData.phone = input.phone;
    if (input.role) updateData.role = input.role;
    if (input.branchId !== undefined) updateData.branchId = input.branchId;

    await db.user.update({
      where: { id },
      data: updateData,
    });

    // Update password if provided
    if (input.password) {
      const hashedPassword = await bcrypt.hash(input.password, 10);
      await db.account.updateMany({
        where: { userId: id, providerId: "credential" },
        data: { password: hashedPassword },
      });
    }

    await createAuditLog({
      action: "UPDATE",
      entityType: "User",
      entityId: id,
      userId: user.id,
      branchId: targetUser.branchId || undefined,
      oldData: { name: targetUser.name, email: targetUser.email, role: targetUser.role },
      newData: updateData,
    });

    revalidatePath("/dashboard/users");

    return { success: true, message: "User updated successfully" };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to update user",
    };
  }
}

export async function toggleUserStatus(id: string): Promise<ActionResult> {
  try {
    const { user } = await requireBranchManager();

    const targetUser = await db.user.findUnique({ where: { id } });
    if (!targetUser) {
      return { success: false, error: "User not found" };
    }

    // Can't deactivate yourself
    if (targetUser.id === user.id) {
      return { success: false, error: "Cannot deactivate your own account" };
    }

    // Branch managers can only toggle users in their branch
    if (user.role === "BRANCH_MANAGER" && targetUser.branchId !== user.branchId) {
      return { success: false, error: "Unauthorized" };
    }

    // Can't deactivate super admins unless you are one
    if (targetUser.role === "SUPER_ADMIN" && user.role !== "SUPER_ADMIN") {
      return { success: false, error: "Cannot modify super admin" };
    }

    const newStatus = !targetUser.isActive;
    await db.user.update({
      where: { id },
      data: { isActive: newStatus },
    });

    await createAuditLog({
      action: "UPDATE",
      entityType: "User",
      entityId: id,
      userId: user.id,
      branchId: targetUser.branchId || undefined,
      oldData: { isActive: targetUser.isActive },
      newData: { isActive: newStatus },
    });

    revalidatePath("/dashboard/users");

    return { 
      success: true, 
      message: newStatus ? "User activated" : "User deactivated" 
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to update user status",
    };
  }
}

export async function getUserStats() {
  const { user } = await requireAuth();

  const where = user.role === "BRANCH_MANAGER" && user.branchId 
    ? { branchId: user.branchId } 
    : {};

  const [total, active, byRole] = await Promise.all([
    db.user.count({ where }),
    db.user.count({ where: { ...where, isActive: true } }),
    db.user.groupBy({
      by: ["role"],
      where,
      _count: true,
    }),
  ]);

  return {
    total,
    active,
    inactive: total - active,
    byRole: byRole.map((r) => ({ role: r.role, count: r._count })),
  };
}
