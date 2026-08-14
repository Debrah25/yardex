/**
 * RBAC (Role-Based Access Control) Middleware
 * Enforces role-based permissions and branch isolation
 */

import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import type { UserRole } from "@/lib/generated/prisma/client";
import { ROUTES } from "@/lib/constants";
import {
  canAccessBranch as checkBranchAccess,
  getBranchFilter as buildBranchFilter,
  hasPermission as checkPermission,
} from "@/lib/utils/access-control";

export interface AuthenticatedUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  branchId: string | null;
  isActive: boolean;
}

export interface AuthContext {
  user: AuthenticatedUser;
  session: {
    id: string;
    expiresAt: Date;
  };
}

/**
 * Get the current authenticated session
 */
export async function getSession(): Promise<AuthContext | null> {
  try {
    const session = await auth.api.getSession({
      headers: await headers(),
    });

    if (!session?.user) {
      return null;
    }

    return {
      user: {
        id: session.user.id,
        name: session.user.name,
        email: session.user.email,
        role: (session.user.role as UserRole) || "GATE_OFFICER",
        branchId: session.user.branchId as string | null,
        isActive: session.user.isActive as boolean ?? true,
      },
      session: {
        id: session.session.id,
        expiresAt: session.session.expiresAt,
      },
    };
  } catch (error) {
    console.error("[RBAC] Failed to get session:", error);
    return null;
  }
}

/**
 * Require authentication - redirects to login if not authenticated
 */
export async function requireAuth(): Promise<AuthContext> {
  const context = await getSession();
  
  if (!context) {
    redirect(ROUTES.LOGIN);
  }

  if (!context.user.isActive) {
    redirect(ROUTES.LOGIN + "?error=account_disabled");
  }

  return context;
}

/**
 * Require specific role(s)
 */
export async function requireRole(...roles: UserRole[]): Promise<AuthContext> {
  const context = await requireAuth();
  
  if (!roles.includes(context.user.role)) {
    redirect(ROUTES.DASHBOARD + "?error=unauthorized");
  }

  return context;
}

/**
 * Require Super Admin role
 */
export async function requireSuperAdmin(): Promise<AuthContext> {
  return requireRole("SUPER_ADMIN");
}

/**
 * Require Branch Manager or higher
 */
export async function requireBranchManager(): Promise<AuthContext> {
  return requireRole("SUPER_ADMIN", "BRANCH_MANAGER");
}

/**
 * Require staff role (any authenticated staff member)
 */
export async function requireStaff(): Promise<AuthContext> {
  return requireRole("SUPER_ADMIN", "BRANCH_MANAGER", "GATE_OFFICER", "ACCOUNTANT");
}

/**
 * Check if user has permission
 */
export function hasPermission(
  role: UserRole,
  permission: Parameters<typeof checkPermission>[1]
): boolean {
  return checkPermission(role, permission);
}

/**
 * Get accessible branch IDs for user
 */
export async function getAccessibleBranchIds(user: AuthenticatedUser): Promise<string[]> {
  if (user.role === "SUPER_ADMIN") {
    const branches = await db.branch.findMany({
      where: { isActive: true },
      select: { id: true },
    });
    return branches.map(b => b.id);
  }

  if (user.branchId) {
    return [user.branchId];
  }

  return [];
}

/**
 * Check if user can access branch
 */
export function canAccessBranch(user: AuthenticatedUser, branchId: string): boolean {
  return checkBranchAccess(user, branchId);
}

/**
 * Validate branch access - throws if unauthorized
 */
export async function validateBranchAccess(
  user: AuthenticatedUser,
  branchId: string
): Promise<void> {
  if (!canAccessBranch(user, branchId)) {
    throw new Error("Unauthorized: Cannot access this branch");
  }
}

/**
 * Get branch filter for database queries
 */
export function getBranchFilter(user: AuthenticatedUser): { branchId?: string } {
  return buildBranchFilter(user);
}

/**
 * Server action wrapper with auth and audit logging
 */
export function withAuth<T extends unknown[], R>(
  handler: (context: AuthContext, ...args: T) => Promise<R>,
  options?: {
    roles?: UserRole[];
    branchRequired?: boolean;
  }
): (...args: T) => Promise<R> {
  return async (...args: T): Promise<R> => {
    const context = await requireAuth();

    if (options?.roles && !options.roles.includes(context.user.role)) {
      throw new Error("Unauthorized: Insufficient permissions");
    }

    if (options?.branchRequired && !context.user.branchId && context.user.role !== "SUPER_ADMIN") {
      throw new Error("Unauthorized: Branch assignment required");
    }

    return handler(context, ...args);
  };
}
