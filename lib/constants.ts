/**
 * Yardex - Application Constants
 */

export const APP_NAME = "Yardex";
export const APP_DESCRIPTION = "Enterprise Multi-Branch Truck Yard & Driver Management System";
export const COMPANY_NAME = "The Cannaland Terminal";

// Pagination defaults
export const DEFAULT_PAGE_SIZE = 20;
export const MAX_PAGE_SIZE = 100;

// Currency
export const CURRENCY = "GHS";
export const CURRENCY_SYMBOL = "₵";

// Time constants (in milliseconds)
export const MINUTE = 60 * 1000;
export const HOUR = 60 * MINUTE;
export const DAY = 24 * HOUR;

// Overstay thresholds
export const OVERSTAY_GRACE_PERIOD_MINUTES = 30;
export const OVERSTAY_REMINDER_BEFORE_MINUTES = 60;

// Feature flags (V2 - Vision)
export const VISION_ENABLED = false;

// Role-based access
export const ROLE_PERMISSIONS = {
  SUPER_ADMIN: {
    canAccessAllBranches: true,
    canManageUsers: true,
    canManageBranches: true,
    canViewReports: true,
    canManageSettings: true,
    canProcessPayments: true,
    canManageBookings: true,
    canManageTrucks: true,
  },
  BRANCH_MANAGER: {
    canAccessAllBranches: false,
    canManageUsers: true,
    canManageBranches: false,
    canViewReports: true,
    canManageSettings: false,
    canProcessPayments: true,
    canManageBookings: true,
    canManageTrucks: true,
  },
  GATE_OFFICER: {
    canAccessAllBranches: false,
    canManageUsers: false,
    canManageBranches: false,
    canViewReports: false,
    canManageSettings: false,
    canProcessPayments: true,
    canManageBookings: true,
    canManageTrucks: true,
  },
  ACCOUNTANT: {
    canAccessAllBranches: false,
    canManageUsers: false,
    canManageBranches: false,
    canViewReports: true,
    canManageSettings: false,
    canProcessPayments: true,
    canManageBookings: false,
    canManageTrucks: false,
  },
} as const;

// WhatsApp Bot Commands
export const WHATSAPP_COMMANDS = {
  BOOK: "BOOK",
  STATUS: "STATUS",
  CANCEL: "CANCEL",
  PAY: "PAY",
  HELP: "HELP",
} as const;

// WhatsApp Bot Messages
export const WHATSAPP_MESSAGES = {
  WELCOME: `Welcome to ${COMPANY_NAME}! 🚛

How can we help you today?
1️⃣ - Parking Only
2️⃣ - Lodging Only
3️⃣ - Parking + Lodging

Reply with the number of your choice.`,

  ASK_PLATE: "Please enter your truck's plate number:",
  ASK_PHONE: "Please enter your phone number for confirmation:",
  ASK_BRANCH: "Please select a branch by entering its number:",
  ASK_DURATION: "How many hours/nights would you like to book?",
  
  BOOKING_CONFIRMED: (ref: string, cost: number) =>
    `✅ Booking Confirmed!
Reference: ${ref}
Amount: ${CURRENCY_SYMBOL}${cost.toFixed(2)}

Present this reference at the gate.`,

  PAYMENT_INSTRUCTIONS: (ref: string, amount: number) =>
    `💰 Payment Required
Reference: ${ref}
Amount: ${CURRENCY_SYMBOL}${amount.toFixed(2)}

Send payment to complete your booking.
Reply PAY when done.`,

  HELP: `Available Commands:
• BOOK - Make a new booking
• STATUS <ref> - Check booking status
• CANCEL <ref> - Cancel a booking
• PAY - Confirm payment
• HELP - Show this message`,

  ERROR: "Sorry, something went wrong. Please try again or contact support.",
  INVALID_COMMAND: "Invalid command. Reply HELP for available commands.",
} as const;

// Status colors for UI
export const STATUS_COLORS = {
  PENDING: "bg-yellow-100 text-yellow-800",
  CONFIRMED: "bg-blue-100 text-blue-800",
  ACTIVE: "bg-green-100 text-green-800",
  COMPLETED: "bg-gray-100 text-gray-800",
  CANCELLED: "bg-red-100 text-red-800",
  EXPIRED: "bg-orange-100 text-orange-800",
  OVERSTAYED: "bg-red-100 text-red-800",
  EXITED: "bg-gray-100 text-gray-800",
} as const;

// Payment method labels
export const PAYMENT_METHOD_LABELS = {
  MOMO_MTN: "MTN Mobile Money",
  MOMO_VODAFONE: "Vodafone Cash",
  MOMO_AIRTELTIGO: "AirtelTigo Money",
  CASH: "Cash",
} as const;

// Service type labels
export const SERVICE_TYPE_LABELS = {
  PARKING: "Parking Only",
  LODGING: "Lodging Only",
  BOTH: "Parking + Lodging",
} as const;

// Routes
export const ROUTES = {
  HOME: "/",
  LOGIN: "/auth/login",
  REGISTER: "/auth/register",
  FORGOT_PASSWORD: "/auth/forgot-password",
  DASHBOARD: "/dashboard",
  BOOKINGS: "/dashboard/bookings",
  TRUCKS: "/dashboard/trucks",
  LODGING: "/dashboard/lodging",
  PAYMENTS: "/dashboard/payments",
  DRIVERS: "/dashboard/drivers",
  BRANCHES: "/dashboard/branches",
  USERS: "/dashboard/users",
  REPORTS: "/dashboard/reports",
  SETTINGS: "/dashboard/settings",
  AUDIT_LOGS: "/dashboard/audit-logs",
  BOOK_ONLINE: "/book",
} as const;
