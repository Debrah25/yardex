/**
 * Smart Notification Service
 * Automatically routes notifications based on branch preferences
 * Supports WhatsApp, SMS, or both channels
 */

import { db } from "@/lib/db";
import type { NotificationChannel } from "@/lib/generated/prisma/client";
import { sendBookingConfirmation } from "./whatsapp";
import { sendBookingConfirmationSMS } from "./sms";
import { sendEntryConfirmation } from "./whatsapp";
import { sendEntryConfirmationSMS } from "./sms";
import { sendOverstayAlert } from "./whatsapp";
import { sendOverstayAlertSMS } from "./sms";
import { sendPaymentReceipt } from "./whatsapp";
import { sendPaymentReceiptSMS } from "./sms";

/**
 * Get branch notification channel preference
 */
async function getBranchChannel(branchId: string): Promise<NotificationChannel> {
  const branch = await db.branch.findUnique({
    where: { id: branchId },
    select: { notificationChannel: true },
  });
  return (branch?.notificationChannel || "WHATSAPP") as NotificationChannel;
}

/**
 * Log notification to database
 */
async function logNotification(
  branchId: string,
  channel: NotificationChannel,
  recipient: string,
  type: string,
  success: boolean,
  messageId?: string,
  error?: string,
  bookingId?: string
) {
  await db.notificationLog.create({
    data: {
      branchId,
      bookingId,
      type: type as any,
      channel,
      recipient,
      message: `${type} notification`,
      status: success ? "SENT" : "FAILED",
      externalId: messageId,
      errorMessage: error,
      sentAt: success ? new Date() : undefined,
    },
  });
}

/**
 * Smart booking confirmation - routes based on branch preference
 */
export async function smartBookingConfirmation(booking: {
  id: string;
  reference: string;
  branchId: string;
  driverName: string;
  driverPhone: string;
  branch: { name: string };
  serviceType: string;
  checkInDate: Date;
  estimatedCost: number;
}): Promise<void> {
  const channel = await getBranchChannel(booking.branchId);

  switch (channel) {
    case "WHATSAPP": {
      const result = await sendBookingConfirmation(
        booking.driverPhone,
        booking.reference,
        booking.driverName,
        booking.branch.name,
        booking.serviceType,
        booking.checkInDate,
        booking.estimatedCost
      );
      await logNotification(
        booking.branchId,
        "WHATSAPP",
        booking.driverPhone,
        "BOOKING_CONFIRMATION",
        result.success,
        result.messageId,
        result.error,
        booking.id
      );
      break;
    }
    case "SMS": {
      const result = await sendBookingConfirmationSMS(
        booking.driverPhone,
        booking.reference,
        booking.branch.name,
        booking.checkInDate
      );
      await logNotification(
        booking.branchId,
        "SMS",
        booking.driverPhone,
        "BOOKING_CONFIRMATION",
        result.success,
        result.messageId,
        result.error,
        booking.id
      );
      break;
    }
  }
}

/**
 * Smart entry confirmation - routes based on branch preference
 */
export async function smartEntryConfirmation(entry: {
  branchId: string;
  ticketId: string;
  plateNumber: string;
  driverPhone: string;
  branch: { name: string };
  parkingSpot: string | null;
  expectedExit: Date;
}): Promise<void> {
  const channel = await getBranchChannel(entry.branchId);

  switch (channel) {
    case "WHATSAPP": {
      const result = await sendEntryConfirmation(
        entry.driverPhone,
        entry.ticketId,
        entry.plateNumber,
        entry.branch.name,
        entry.parkingSpot,
        entry.expectedExit
      );
      await logNotification(
        entry.branchId,
        "WHATSAPP",
        entry.driverPhone,
        "ENTRY_CONFIRMATION",
        result.success,
        result.messageId,
        result.error
      );
      break;
    }
    case "SMS": {
      const result = await sendEntryConfirmationSMS(
        entry.driverPhone,
        entry.ticketId,
        entry.expectedExit
      );
      await logNotification(
        entry.branchId,
        "SMS",
        entry.driverPhone,
        "ENTRY_CONFIRMATION",
        result.success,
        result.messageId,
        result.error
      );
      break;
    }
  }
}

/**
 * Smart overstay alert - routes based on branch preference
 */
export async function smartOverstayAlert(alert: {
  branchId: string;
  ticketId: string;
  plateNumber: string;
  driverPhone: string;
  overstayMinutes: number;
  additionalCharge: number;
}): Promise<void> {
  const channel = await getBranchChannel(alert.branchId);

  switch (channel) {
    case "WHATSAPP": {
      const result = await sendOverstayAlert(
        alert.driverPhone,
        alert.ticketId,
        alert.plateNumber,
        alert.overstayMinutes,
        alert.additionalCharge
      );
      await logNotification(
        alert.branchId,
        "WHATSAPP",
        alert.driverPhone,
        "OVERSTAY_ALERT",
        result.success,
        result.messageId,
        result.error
      );
      break;
    }
    case "SMS": {
      const result = await sendOverstayAlertSMS(
        alert.driverPhone,
        alert.ticketId,
        alert.additionalCharge
      );
      await logNotification(
        alert.branchId,
        "SMS",
        alert.driverPhone,
        "OVERSTAY_ALERT",
        result.success,
        result.messageId,
        result.error
      );
      break;
    }
  }
}

/**
 * Smart payment receipt - routes based on branch preference
 */
export async function smartPaymentReceipt(receipt: {
  branchId: string;
  driverPhone: string;
  receiptNumber: string;
  amount: number;
  paymentMethod: string;
  reference: string;
}): Promise<void> {
  const channel = await getBranchChannel(receipt.branchId);

  switch (channel) {
    case "WHATSAPP": {
      const result = await sendPaymentReceipt(
        receipt.driverPhone,
        receipt.receiptNumber,
        receipt.amount,
        receipt.paymentMethod,
        receipt.reference
      );
      await logNotification(
        receipt.branchId,
        "WHATSAPP",
        receipt.driverPhone,
        "RECEIPT",
        result.success,
        result.messageId,
        result.error
      );
      break;
    }
    case "SMS": {
      const result = await sendPaymentReceiptSMS(
        receipt.driverPhone,
        receipt.receiptNumber,
        receipt.amount
      );
      await logNotification(
        receipt.branchId,
        "SMS",
        receipt.driverPhone,
        "RECEIPT",
        result.success,
        result.messageId,
        result.error
      );
      break;
    }
  }
}
