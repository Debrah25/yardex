import { getLodgings, getRooms } from "@/lib/actions/lodging";
import { getActiveBranches } from "@/lib/actions/branches";
import { getSession } from "@/lib/rbac";
import { LodgingPage } from "@/components/client/lodging-page";
import { isFeatureEnabled } from "@/lib/services/feature-flags";
import { redirect } from "next/navigation";

export const metadata = {
  title: "Lodging - Yardex",
};

export default async function LodgingPageRoute() {
  const session = await getSession();
  if (!session) return null;

  // Check if lodging feature is enabled
  const lodgingEnabled = await isFeatureEnabled("LODGING_MANAGEMENT");
  if (!lodgingEnabled) {
    redirect("/dashboard");
  }

  // Check payment feature flags
  const [rooms, { data: lodgings }, branches, cashEnabled, paystackEnabled] = await Promise.all([
    getRooms(),
    getLodgings(),
    getActiveBranches(),
    isFeatureEnabled("CASH_PAYMENTS"),
    isFeatureEnabled("PAYSTACK_INTEGRATION"),
  ]);

  return (
    <LodgingPage
      rooms={rooms as any}
      lodgings={lodgings as any}
      branches={branches}
      enabledPaymentMethods={{
        cash: cashEnabled,
        paystack: paystackEnabled,
      }}
    />
  );
}
