/**
 * Configure payment methods to use Paystack only
 * Disables Mobile Money and Cash payments
 */

import { PrismaClient } from "../lib/generated/prisma/index.js";

const prisma = new PrismaClient();

async function configurePaystackOnly() {
  console.log("🔧 Configuring payment methods for Paystack only...\n");

  try {
    // Disable Mobile Money
    await prisma.featureFlag.update({
      where: { key: "MOBILE_MONEY_PAYMENTS" },
      data: { isEnabled: false },
    });
    console.log("✓ Disabled Mobile Money Payments");

    // Disable Cash Payments
    await prisma.featureFlag.update({
      where: { key: "CASH_PAYMENTS" },
      data: { isEnabled: false },
    });
    console.log("✓ Disabled Cash Payments");

    // Enable Paystack
    await prisma.featureFlag.update({
      where: { key: "PAYSTACK_INTEGRATION" },
      data: { isEnabled: true },
    });
    console.log("✓ Enabled Paystack Integration");

    console.log("\n✅ Payment configuration complete!");
    console.log("\nActive payment methods:");
    console.log("  ✅ Paystack");
    console.log("\nDisabled payment methods:");
    console.log("  ❌ Mobile Money (MTN, Vodafone, AirtelTigo)");
    console.log("  ❌ Cash Payments");
  } catch (error) {
    console.error("\n❌ Error:", error.message);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

configurePaystackOnly();
