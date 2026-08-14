import { getAuditLogs, getAuditLogStats } from "@/lib/actions/audit";
import { getSession } from "@/lib/rbac";
import { AuditLogsPage } from "@/components/client/audit-logs-page";
import { redirect } from "next/navigation";
import { isFeatureEnabled } from "@/lib/services/feature-flags";

export const metadata = {
  title: "Audit Logs - Yardex",
};

interface PageProps {
  searchParams: Promise<{ page?: string; action?: string }>;
}

export default async function AuditLogsPageRoute({ searchParams }: PageProps) {
  const params = await searchParams;
  const session = await getSession();
  
  if (!session || session.user.role !== "SUPER_ADMIN") {
    redirect("/dashboard");
  }

  // Check if audit logs feature is enabled
  const auditLogsEnabled = await isFeatureEnabled("AUDIT_LOGS");
  if (!auditLogsEnabled) {
    redirect("/dashboard");
  }

  const page = parseInt(params.page || "1");

  const [{ data: logs, pagination }, stats] = await Promise.all([
    getAuditLogs({ page, action: params.action }),
    getAuditLogStats(),
  ]);

  return (
    <AuditLogsPage
      logs={logs as Parameters<typeof AuditLogsPage>[0]["logs"]}
      stats={stats}
      pagination={pagination}
    />
  );
}
