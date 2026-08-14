import { getPayments, getPaymentSummary } from "@/lib/actions/payments";
import { getSession } from "@/lib/rbac";
import { PaymentsTable } from "@/components/client/payments-table";
import { StatsCard, StatsGrid } from "@/components/client/stats-card";
import { CURRENCY_SYMBOL } from "@/lib/constants";

export const metadata = {
  title: "Payments - Yardex",
};

interface PageProps {
  searchParams: Promise<{ page?: string; status?: string; method?: string }>;
}

export default async function PaymentsPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const session = await getSession();
  if (!session) return null;

  const page = parseInt(params.page || "1");
  const { data: payments, pagination } = await getPayments({
    page,
    status: params.status,
  });

  const summary = await getPaymentSummary();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-slate-900">Payments</h1>
        <p className="text-sm sm:text-base text-slate-500">Track and manage all payment transactions</p>
      </div>

      <StatsGrid columns={4}>
        <StatsCard
          title="Today"
          value={`${CURRENCY_SYMBOL}${summary.todayTotal.toLocaleString()}`}
          icon="dollar"
          variant="success"
        />
        <StatsCard
          title="This Month"
          value={`${CURRENCY_SYMBOL}${summary.monthTotal.toLocaleString()}`}
          icon="dollar"
        />
        <StatsCard
          title="Pending"
          value={`${CURRENCY_SYMBOL}${summary.pendingAmount.toLocaleString()}`}
          icon="clock"
          variant={summary.pendingAmount > 0 ? "warning" : "default"}
        />
        <StatsCard
          title="Cash vs MoMo"
          value={`${Math.round((summary.cashTotal / (summary.cashTotal + summary.momoTotal || 1)) * 100)}% / ${Math.round((summary.momoTotal / (summary.cashTotal + summary.momoTotal || 1)) * 100)}%`}
          description="This month"
          icon="credit"
        />
      </StatsGrid>

      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <PaymentsTable payments={payments} pagination={pagination} />
      </div>
    </div>
  );
}
