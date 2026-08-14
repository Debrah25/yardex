/**
 * Yardex - Type Definitions
 * Enterprise Multi-Branch Truck Yard & Driver Management System
 */

import type {
  UserRole,
  BookingType,
  BookingStatus,
  ServiceType,
  TruckStatus,
  PaymentMethod,
  PaymentStatus,
  NotificationType,
  NotificationChannel,
  NotificationStatus,
  AuditAction,
  RoomStatus,
} from "@/lib/generated/prisma/client";

// Re-export Prisma enums for convenience
export type {
  UserRole,
  BookingType,
  BookingStatus,
  ServiceType,
  TruckStatus,
  PaymentMethod,
  PaymentStatus,
  NotificationType,
  NotificationChannel,
  NotificationStatus,
  AuditAction,
  RoomStatus,
};

// =============================================================================
// PAGINATION TYPES
// =============================================================================

export interface PaginationParams {
  page?: number;
  limit?: number;
  cursor?: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
    hasMore: boolean;
    nextCursor?: string;
  };
}

export interface FilterParams {
  branchId?: string;
  status?: string;
  dateFrom?: Date;
  dateTo?: Date;
  search?: string;
  plateNumber?: string;
  driverPhone?: string;
}

// =============================================================================
// USER & AUTH TYPES
// =============================================================================

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  branchId: string | null;
  image: string | null;
}

export interface AuthSession {
  user: SessionUser;
  session: {
    id: string;
    expiresAt: Date;
  };
}

// =============================================================================
// BRANCH TYPES
// =============================================================================

export interface BranchStats {
  activeTrucks: number;
  availableParking: number;
  occupiedRooms: number;
  availableRooms: number;
  todayRevenue: number;
  unpaidBalance: number;
  overstayedTrucks: number;
}

export interface BranchWithStats {
  id: string;
  name: string;
  location: string;
  parkingCapacity: number;
  lodgingCapacity: number;
  stats: BranchStats;
}

// =============================================================================
// BOOKING TYPES
// =============================================================================

export interface CreateBookingInput {
  branchId: string;
  serviceType: ServiceType;
  bookingType: BookingType;
  plateNumber: string;
  driverName: string;
  driverPhone: string;
  company?: string;
  checkInDate: Date;
  checkOutDate: Date;
  roomId?: string;
  notes?: string;
}

export interface BookingWithRelations {
  id: string;
  reference: string;
  branchId: string;
  branch: {
    id: string;
    name: string;
    location: string;
  };
  bookingType: BookingType;
  serviceType: ServiceType;
  status: BookingStatus;
  plateNumber: string;
  driverName: string;
  driverPhone: string;
  company: string | null;
  checkInDate: Date;
  checkOutDate: Date;
  actualCheckIn: Date | null;
  actualCheckOut: Date | null;
  estimatedCost: number;
  totalCost: number | null;
  paidAmount: number;
  balanceDue: number;
  room?: {
    id: string;
    roomNumber: string;
  } | null;
  payments?: Array<{
    id: string;
    amount: number;
    method: string;
    status: string;
    createdAt: Date;
  }>;
  createdAt: Date;
  updatedAt: Date;
}

// =============================================================================
// TRUCK ENTRY TYPES
// =============================================================================

export interface CreateTruckEntryInput {
  branchId: string;
  bookingId?: string;
  plateNumber: string;
  driverName: string;
  driverPhone: string;
  company?: string;
  purpose?: string;
  parkingSpot?: string;
  expectedExit: Date;
}

export interface TruckEntryWithRelations {
  id: string;
  ticketId: string;
  branchId: string;
  branch: {
    id: string;
    name: string;
    location: string;
  };
  plateNumber: string;
  driverName: string;
  driverPhone: string;
  company: string | null;
  purpose: string | null;
  parkingSpot: string | null;
  status: TruckStatus;
  entryTime: Date;
  expectedExit: Date;
  exitTime: Date | null;
  totalCharge: number;
  paidAmount: number;
  overstayMinutes: number;
  notes: string | null;
  payments?: Array<{
    id: string;
    amount: number;
    method: string;
    status: string;
    createdAt: Date;
  }>;
}

// =============================================================================
// PAYMENT TYPES
// =============================================================================

export interface CreatePaymentInput {
  branchId: string;
  driverId?: string;
  bookingId?: string;
  truckEntryId?: string;
  lodgingId?: string;
  amount: number;
  method: PaymentMethod;
  momoNumber?: string;
  notes?: string;
}

export interface MoMoPaymentRequest {
  amount: number;
  phone: string;
  network: "MTN" | "VODAFONE" | "AIRTELTIGO";
  reference: string;
  description: string;
}

export interface MoMoPaymentResponse {
  success: boolean;
  transactionId?: string;
  message: string;
  status: "PENDING" | "SUCCESS" | "FAILED";
}

// =============================================================================
// NOTIFICATION TYPES
// =============================================================================

export interface SendNotificationInput {
  branchId: string;
  bookingId?: string;
  type: NotificationType;
  channel: NotificationChannel;
  recipient: string;
  subject?: string;
  message: string;
}

export interface WhatsAppMessage {
  to: string;
  message: string;
  templateId?: string;
  variables?: Record<string, string>;
}

export interface SMSMessage {
  to: string;
  message: string;
  senderId?: string;
}

// =============================================================================
// WHATSAPP BOT TYPES
// =============================================================================

export type WhatsAppBotState =
  | "IDLE"
  | "AWAITING_SERVICE"
  | "AWAITING_BRANCH"
  | "AWAITING_PLATE"
  | "AWAITING_PHONE"
  | "AWAITING_DURATION"
  | "AWAITING_PAYMENT"
  | "COMPLETED";

export interface WhatsAppBotStateData {
  serviceType?: ServiceType;
  branchId?: string;
  plateNumber?: string;
  phone?: string;
  duration?: number;
  bookingId?: string;
  estimatedCost?: number;
}

export interface WhatsAppIncomingMessage {
  from: string;
  message: string;
  messageId: string;
  timestamp: string;
}

// =============================================================================
// DASHBOARD TYPES
// =============================================================================

export interface SuperAdminDashboard {
  totalBranches: number;
  activeBranches: number;
  totalRevenue: number;
  todayRevenue: number;
  totalTrucks: number;
  activeTrucks: number;
  overstayedTrucks: number;
  totalBookings: number;
  pendingPayments: number;
  branchComparison: BranchWithStats[];
}

export interface BranchDashboard {
  branchId: string;
  branchName: string;
  activeTrucks: number;
  parkingOccupancy: number;
  lodgingOccupancy: number;
  todayRevenue: number;
  weekRevenue: number;
  monthRevenue: number;
  unpaidBalance: number;
  overstayedCount: number;
  recentEntries: TruckEntryWithRelations[];
  recentBookings: BookingWithRelations[];
}

// =============================================================================
// ACTION RESPONSE TYPES
// =============================================================================

export interface ActionResult<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

// =============================================================================
// AUDIT TYPES
// =============================================================================

export interface AuditLogEntry {
  id: string;
  action: AuditAction;
  entityType: string;
  entityId: string | null;
  userId: string | null;
  userName: string | null;
  branchId: string | null;
  branchName: string | null;
  oldData: Record<string, unknown> | null;
  newData: Record<string, unknown> | null;
  ipAddress: string | null;
  createdAt: Date;
}
