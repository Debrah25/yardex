/**
 * Server Actions Export
 * Central export for all server actions
 */

// Booking actions
export {
  createBooking,
  createPublicBooking,
  getBookings,
  getBookingById,
  getBookingByReference,
  updateBookingStatus,
  cancelBooking,
  confirmBooking,
} from "./bookings";

// Truck entry actions
export {
  createTruckEntry,
  processTruckExit,
  getTruckEntries,
  getActiveTrucks,
  flagOverstayedTrucks,
  getTruckEntryByTicket,
} from "./trucks";

// Payment actions
export {
  initiateMoMoPaymentAction,
  recordCashPaymentAction,
  getPayments,
  getPaymentSummary,
  getUnpaidBalance,
} from "./payments";

// Branch actions
export {
  createBranch,
  updateBranch,
  getBranchesWithStats,
  getBranchById,
  getAvailableRooms,
  getActiveBranches,
} from "./branches";

// Dashboard actions
export {
  getSuperAdminDashboard,
  getBranchDashboard,
  getQuickStats,
} from "./dashboard";

// WhatsApp bot actions
export {
  processWhatsAppMessage,
  resetConversation,
} from "./whatsapp-bot";

// Paystack payment actions
export {
  checkPaystackAvailable,
  initiatePaystackPayment,
  chargePaystackMoMo,
  verifyPaystackPayment,
} from "./paystack";

// Feature flags actions
export {
  getFeatureFlags,
  toggleFeatureFlag,
  setBranchFeatureFlag,
  removeBranchFeatureFlag,
  getBranchFeatureFlags,
  initializeFeatureFlagsAction,
  bulkUpdateFeatureFlags,
} from "./feature-flags";
