"use server";

import { db } from "@/lib/db";
import { requireSuperAdmin, requireAuth, getBranchFilter } from "@/lib/rbac";
import { DEFAULT_PAGE_SIZE } from "@/lib/constants";

interface GetAuditLogsParams {
  page?: number;
  action?: string;
  entityType?: string;
  userId?: string;
  from?: Date;
  to?: Date;
}

export async function getAuditLogs(params: GetAuditLogsParams = {}) {
  const { user } = await requireAuth();
  const branchFilter = getBranchFilter(user);
  
  // Only super admin can see all audit logs
  if (user.role !== "SUPER_ADMIN" && !branchFilter.branchId) {
    return { data: [], pagination: { page: 1, totalPages: 0, total: 0, hasMore: false } };
  }

  const page = params.page || 1;
  const take = DEFAULT_PAGE_SIZE;
  const skip = (page - 1) * take;

  const where = {
    ...(branchFilter.branchId ? { branchId: branchFilter.branchId } : {}),
    ...(params.action ? { action: params.action as any } : {}),
    ...(params.entityType ? { entityType: params.entityType } : {}),
    ...(params.userId ? { userId: params.userId } : {}),
    ...(params.from || params.to
      ? {
          createdAt: {
            ...(params.from ? { gte: params.from } : {}),
            ...(params.to ? { lte: params.to } : {}),
          },
        }
      : {}),
  };

  const [data, total] = await Promise.all([
    db.auditLog.findMany({
      where,
      include: {
        user: { select: { id: true, name: true, email: true } },
        branch: { select: { id: true, name: true } },
      },
      orderBy: { createdAt: "desc" },
      take,
      skip,
    }),
    db.auditLog.count({ where }),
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

export async function getAuditLogStats() {
  await requireSuperAdmin();

  const now = new Date();
  const last24Hours = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  const last7Days = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

  const [total, last24h, last7d, byAction] = await Promise.all([
    db.auditLog.count(),
    db.auditLog.count({ where: { createdAt: { gte: last24Hours } } }),
    db.auditLog.count({ where: { createdAt: { gte: last7Days } } }),
    db.auditLog.groupBy({
      by: ["action"],
      _count: true,
      orderBy: { _count: { action: "desc" } },
    }),
  ]);

  return {
    total,
    last24Hours: last24h,
    last7Days: last7d,
    byAction: byAction.map((a) => ({ action: a.action, count: a._count })),
  };
}
