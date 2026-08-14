/**
 * Feature Flags System
 * Centralized feature flag definitions and constants
 */

export const FEATURE_CATEGORIES = {
  GENERAL: "GENERAL",
  OPERATIONS: "OPERATIONS",
  PAYMENTS: "PAYMENTS",
  NOTIFICATIONS: "NOTIFICATIONS",
  INTEGRATIONS: "INTEGRATIONS",
  ANALYTICS: "ANALYTICS",
} as const;

export type FeatureCategory = keyof typeof FEATURE_CATEGORIES;

/**
 * Feature Flag Keys
 * Add new feature flags here
 */
export const FEATURE_FLAGS = {
  // Operations
  TRUCK_TICKETING: "TRUCK_TICKETING",
  LODGING_MANAGEMENT: "LODGING_MANAGEMENT",
  BOOKING_SYSTEM: "BOOKING_SYSTEM",
  DRIVER_MANAGEMENT: "DRIVER_MANAGEMENT",
  OVERSTAY_DETECTION: "OVERSTAY_DETECTION",
  
  // Payments
  MOBILE_MONEY_PAYMENTS: "MOBILE_MONEY_PAYMENTS",
  CASH_PAYMENTS: "CASH_PAYMENTS",
  PAYSTACK_INTEGRATION: "PAYSTACK_INTEGRATION",
  PAYMENT_RECEIPTS: "PAYMENT_RECEIPTS",
  
  // Notifications
  WHATSAPP_NOTIFICATIONS: "WHATSAPP_NOTIFICATIONS",
  SMS_NOTIFICATIONS: "SMS_NOTIFICATIONS",
  EMAIL_NOTIFICATIONS: "EMAIL_NOTIFICATIONS",
  WHATSAPP_BOT: "WHATSAPP_BOT",
  
  // Analytics & Reports
  DASHBOARD_ANALYTICS: "DASHBOARD_ANALYTICS",
  REPORTS_MODULE: "REPORTS_MODULE",
  AUDIT_LOGS: "AUDIT_LOGS",
  
  // Integrations
  VISION_AI: "VISION_AI",
  ANPR_SYSTEM: "ANPR_SYSTEM",
  
  // General
  MULTI_BRANCH: "MULTI_BRANCH",
  QR_CODE_GENERATION: "QR_CODE_GENERATION",
  ONLINE_BOOKING_PORTAL: "ONLINE_BOOKING_PORTAL",
} as const;

export type FeatureFlagKey = keyof typeof FEATURE_FLAGS;

/**
 * Feature Flag Definitions
 * Metadata for each feature flag
 */
export const FEATURE_FLAG_DEFINITIONS: Record<
  FeatureFlagKey,
  {
    name: string;
    description: string;
    category: FeatureCategory;
    isSystem: boolean;
    defaultEnabled: boolean;
  }
> = {
  // Operations
  TRUCK_TICKETING: {
    name: "Truck Ticketing",
    description: "Enable truck entry/exit tracking and ticketing system",
    category: "OPERATIONS",
    isSystem: false,
    defaultEnabled: true,
  },
  LODGING_MANAGEMENT: {
    name: "Lodging Management",
    description: "Enable driver lodging and room management features",
    category: "OPERATIONS",
    isSystem: false,
    defaultEnabled: true,
  },
  BOOKING_SYSTEM: {
    name: "Booking System",
    description: "Enable booking creation and management",
    category: "OPERATIONS",
    isSystem: false,
    defaultEnabled: true,
  },
  DRIVER_MANAGEMENT: {
    name: "Driver Management",
    description: "Enable driver profiles, blacklist, and loyalty features",
    category: "OPERATIONS",
    isSystem: true,
    defaultEnabled: true,
  },
  OVERSTAY_DETECTION: {
    name: "Overstay Detection",
    description: "Automatically detect and charge for overstays",
    category: "OPERATIONS",
    isSystem: false,
    defaultEnabled: true,
  },
  
  // Payments
  MOBILE_MONEY_PAYMENTS: {
    name: "Mobile Money Payments",
    description: "Enable MTN, Vodafone, and AirtelTigo mobile money payments",
    category: "PAYMENTS",
    isSystem: false,
    defaultEnabled: false,
  },
  CASH_PAYMENTS: {
    name: "Cash Payments",
    description: "Enable cash payment processing",
    category: "PAYMENTS",
    isSystem: false,
    defaultEnabled: false,
  },
  PAYSTACK_INTEGRATION: {
    name: "Paystack Integration",
    description: "Enable Paystack payment gateway for online payments",
    category: "PAYMENTS",
    isSystem: true,
    defaultEnabled: true,
  },
  PAYMENT_RECEIPTS: {
    name: "Payment Receipts",
    description: "Generate and send payment receipts",
    category: "PAYMENTS",
    isSystem: true,
    defaultEnabled: true,
  },
  
  // Notifications
  WHATSAPP_NOTIFICATIONS: {
    name: "WhatsApp Notifications",
    description: "Send notifications via WhatsApp",
    category: "NOTIFICATIONS",
    isSystem: false,
    defaultEnabled: true,
  },
  SMS_NOTIFICATIONS: {
    name: "SMS Notifications",
    description: "Send notifications via SMS",
    category: "NOTIFICATIONS",
    isSystem: false,
    defaultEnabled: true,
  },
  EMAIL_NOTIFICATIONS: {
    name: "Email Notifications",
    description: "Send notifications via email",
    category: "NOTIFICATIONS",
    isSystem: true,
    defaultEnabled: true,
  },
  WHATSAPP_BOT: {
    name: "WhatsApp Bot",
    description: "Enable WhatsApp bot for bookings and queries",
    category: "NOTIFICATIONS",
    isSystem: true,
    defaultEnabled: true,
  },
  
  // Analytics & Reports
  DASHBOARD_ANALYTICS: {
    name: "Dashboard Analytics",
    description: "Show analytics and metrics on dashboard",
    category: "ANALYTICS",
    isSystem: true,
    defaultEnabled: true,
  },
  REPORTS_MODULE: {
    name: "Reports Module",
    description: "Enable comprehensive reporting features",
    category: "ANALYTICS",
    isSystem: false,
    defaultEnabled: true,
  },
  AUDIT_LOGS: {
    name: "Audit Logs",
    description: "Track all system actions for compliance",
    category: "ANALYTICS",
    isSystem: true,
    defaultEnabled: true,
  },
  
  // Integrations
  VISION_AI: {
    name: "Vision AI",
    description: "Enable AI-powered camera vision features",
    category: "INTEGRATIONS",
    isSystem: true,
    defaultEnabled: false,
  },
  ANPR_SYSTEM: {
    name: "ANPR System",
    description: "Automatic Number Plate Recognition system",
    category: "INTEGRATIONS",
    isSystem: true,
    defaultEnabled: false,
  },
  
  // General
  MULTI_BRANCH: {
    name: "Multi-Branch Support",
    description: "Enable multi-branch operations",
    category: "GENERAL",
    isSystem: true,
    defaultEnabled: true,
  },
  QR_CODE_GENERATION: {
    name: "QR Code Generation",
    description: "Generate QR codes for bookings and tickets",
    category: "GENERAL",
    isSystem: true,
    defaultEnabled: true,
  },
  ONLINE_BOOKING_PORTAL: {
    name: "Online Booking Portal",
    description: "Enable public online booking portal",
    category: "GENERAL",
    isSystem: true,
    defaultEnabled: true,
  },
};

/**
 * Get all feature flags grouped by category
 */
export function getFeatureFlagsByCategory(): Record<FeatureCategory, FeatureFlagKey[]> {
  const grouped: Record<string, FeatureFlagKey[]> = {};
  
  for (const category of Object.keys(FEATURE_CATEGORIES)) {
    grouped[category] = [];
  }
  
  for (const [key, definition] of Object.entries(FEATURE_FLAG_DEFINITIONS)) {
    grouped[definition.category].push(key as FeatureFlagKey);
  }
  
  return grouped as Record<FeatureCategory, FeatureFlagKey[]>;
}
