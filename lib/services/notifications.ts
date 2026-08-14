/**
 * Notification Service
 * Unified interface for sending notifications via WhatsApp, SMS, and Email
 * Supports intelligent routing based on branch notification channel preferences
 * Respects feature flags for each notification channel
 */

import { db } from "@/lib/db";
import type { NotificationType, NotificationChannel } from "@/lib/generated/prisma/client";
import { sendWhatsApp, sendBookingConfirmation, sendEntryConfirmation, sendExpiryReminder, sendOverstayAlert, sendPaymentReceipt } from "./whatsapp";
import { sendSMS, sendBookingConfirmationSMS, sendEntryConfirmationSMS, sendExpiryReminderSMS, sendOverstayAlertSMS, sendPaymentReceiptSMS } from "./sms";
import { sendEmail } from "./email";
import { isFeatureEnabled } from "./feature-flags";

/**
 * Get the preferred notification channel for a branch
 */
export async function getBranchNotificationChannel(branchId: string): Promise<NotificationChannel> {
  const branch = await db.branch.findUnique({
    where: { id: branchId },
    select: { notificationChannel: true },
  });
  
  return (branch?.notificationChannel || "WHATSAPP") as NotificationChannel;
}

export interface NotificationOptions {
  branchId: string;
  bookingId?: string;
  type: NotificationType;
  channel: NotificationChannel;
  recipient: string;
  subject?: string;
  message: string;
}

export interface NotificationResult {
  success: boolean;
  notificationId?: string;
  externalId?: string;
  error?: string;
}

/**
 * Send a notification and log it to the database
 */
export async function sendNotification(options: NotificationOptions): Promise<NotificationResult> {
  // Check feature flags for the requested channel
  const [whatsappEnabled, smsEnabled, emailEnabled] = await Promise.all([
    isFeatureEnabled("WHATSAPP_NOTIFICATIONS"),
    isFeatureEnabled("SMS_NOTIFICATIONS"),
    isFeatureEnabled("EMAIL_NOTIFICATIONS"),
  ]);

  // Skip if the requested channel is disabled
  if (options.channel === "WHATSAPP" && !whatsappEnabled) {
    return { success: false, error: "WhatsApp notifications are disabled" };
  }
  if (options.channel === "SMS" && !smsEnabled) {
    return { success: false, error: "SMS notifications are disabled" };
  }
  if (options.channel === "EMAIL" && !emailEnabled) {
    return { success: false, error: "Email notifications are disabled" };
  }

  const notificationLog = await db.notificationLog.create({
    data: {
      branchId: options.branchId,
      bookingId: options.bookingId,
      type: options.type,
      channel: options.channel,
      recipient: options.recipient,
      subject: options.subject,
      message: options.message,
      status: "PENDING",
    },
  });

  let success = false;
  let externalId: string | undefined;
  let errorMessage: string | undefined;

  try {
    switch (options.channel) {
      case "WHATSAPP": {
        const result = await sendWhatsApp({
          to: options.recipient,
          message: options.message,
        });
        success = result.success;
        externalId = result.messageId;
        errorMessage = result.error;
        break;
      }
      case "SMS": {
        const result = await sendSMS({
          to: options.recipient,
          message: options.message,
        });
        success = result.success;
        externalId = result.messageId;
        errorMessage = result.error;
        break;
      }
      case "EMAIL": {
        success = await sendEmail({
          to: options.recipient,
          subject: options.subject || "Cannaland Terminal Notification",
          html: options.message,
        });
        if (!success) errorMessage = "Failed to send email";
        break;
      }
    }

    await db.notificationLog.update({
      where: { id: notificationLog.id },
      data: {
        status: success ? "SENT" : "FAILED",
        externalId,
        errorMessage,
        sentAt: success ? new Date() : undefined,
      },
    });

    return {
      success,
      notificationId: notificationLog.id,
      externalId,
      error: errorMessage,
    };
  } catch (error) {
    const err = error instanceof Error ? error.message : "Unknown error";
    
    await db.notificationLog.update({
      where: { id: notificationLog.id },
      data: {
        status: "FAILED",
        errorMessage: err,
      },
    });

    return {
      success: false,
      notificationId: notificationLog.id,
      error: err,
    };
  }
}

/**
 * Send booking confirmation notification (WhatsApp + SMS)
 */
export async function notifyBookingConfirmation(booking: {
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
  // Check feature flags
  const [whatsappEnabled, smsEnabled] = await Promise.all([
    isFeatureEnabled("WHATSAPP_NOTIFICATIONS"),
    isFeatureEnabled("SMS_NOTIFICATIONS"),
  ]);

  // Send WhatsApp if enabled
  if (whatsappEnabled) {
    const waResult = await sendBookingConfirmation(
      booking.driverPhone,
      booking.reference,
      booking.driverName,
      booking.branch.name,
      booking.serviceType,
      booking.checkInDate,
      booking.estimatedCost
    );

    await db.notificationLog.create({
      data: {
        branchId: booking.branchId,
        bookingId: booking.id,
        type: "BOOKING_CONFIRMATION",
        channel: "WHATSAPP",
        recipient: booking.driverPhone,
        message: `Booking ${booking.reference} confirmed`,
        status: waResult.success ? "SENT" : "FAILED",
        externalId: waResult.messageId,
        errorMessage: waResult.error,
        sentAt: waResult.success ? new Date() : undefined,
      },
    });
  }

  // Send SMS if enabled
  if (smsEnabled) {
    const smsResult = await sendBookingConfirmationSMS(
      booking.driverPhone,
      booking.reference,
      booking.branch.name,
      booking.checkInDate
    );

    await db.notificationLog.create({
      data: {
        branchId: booking.branchId,
        bookingId: booking.id,
        type: "BOOKING_CONFIRMATION",
        channel: "SMS",
        recipient: booking.driverPhone,
        message: `Booking ${booking.reference} confirmed`,
        status: smsResult.success ? "SENT" : "FAILED",
        externalId: smsResult.messageId,
        errorMessage: smsResult.error,
        sentAt: smsResult.success ? new Date() : undefined,
      },
    });
  }
}

/**
 * Send entry confirmation notification
 */
export async function notifyEntryConfirmation(entry: {
  branchId: string;
  ticketId: string;
  plateNumber: string;
  driverPhone: string;
  branch: { name: string };
  parkingSpot: string | null;
  expectedExit: Date;
}): Promise<void> {
  const [whatsappEnabled, smsEnabled] = await Promise.all([
    isFeatureEnabled("WHATSAPP_NOTIFICATIONS"),
    isFeatureEnabled("SMS_NOTIFICATIONS"),
  ]);

  if (whatsappEnabled) {
    await sendEntryConfirmation(
      entry.driverPhone,
      entry.ticketId,
      entry.plateNumber,
      entry.branch.name,
      entry.parkingSpot,
      entry.expectedExit
    );

    await db.notificationLog.create({
      data: {
        branchId: entry.branchId,
        type: "ENTRY_LOG",
        channel: "WHATSAPP",
        recipient: entry.driverPhone,
        message: `Entry confirmed: ${entry.ticketId}`,
        status: "SENT",
        sentAt: new Date(),
      },
    });
  }

  if (smsEnabled) {
    await sendEntryConfirmationSMS(
      entry.driverPhone,
      entry.ticketId,
      entry.expectedExit
    );
  }
}

/**
 * Send expiry reminder notification
 */
export async function notifyExpiryReminder(entry: {
  branchId: string;
  ticketId: string;
  plateNumber: string;
  driverPhone: string;
  expectedExit: Date;
}): Promise<void> {
  const [whatsappEnabled, smsEnabled] = await Promise.all([
    isFeatureEnabled("WHATSAPP_NOTIFICATIONS"),
    isFeatureEnabled("SMS_NOTIFICATIONS"),
  ]);

  if (whatsappEnabled) {
    await sendExpiryReminder(
      entry.driverPhone,
      entry.ticketId,
      entry.plateNumber,
      entry.expectedExit
    );

    await db.notificationLog.create({
      data: {
        branchId: entry.branchId,
        type: "EXPIRY_REMINDER",
        channel: "WHATSAPP",
        recipient: entry.driverPhone,
        message: `Expiry reminder: ${entry.ticketId}`,
        status: "SENT",
        sentAt: new Date(),
      },
    });
  }

  if (smsEnabled) {
    await sendExpiryReminderSMS(
      entry.driverPhone,
      entry.ticketId,
      entry.expectedExit
    );
  }
}

/**
 * Send overstay alert notification
 */
export async function notifyOverstayAlert(entry: {
  branchId: string;
  ticketId: string;
  plateNumber: string;
  driverPhone: string;
  overstayMinutes: number;
  additionalCharge: number;
}): Promise<void> {
  const [whatsappEnabled, smsEnabled] = await Promise.all([
    isFeatureEnabled("WHATSAPP_NOTIFICATIONS"),
    isFeatureEnabled("SMS_NOTIFICATIONS"),
  ]);

  if (whatsappEnabled) {
    await sendOverstayAlert(
      entry.driverPhone,
      entry.ticketId,
      entry.plateNumber,
      entry.overstayMinutes,
      entry.additionalCharge
    );

    await db.notificationLog.create({
      data: {
        branchId: entry.branchId,
        type: "OVERSTAY_ALERT",
        channel: "WHATSAPP",
        recipient: entry.driverPhone,
        message: `Overstay alert: ${entry.ticketId}`,
        status: "SENT",
        sentAt: new Date(),
      },
    });
  }

  if (smsEnabled) {
    await sendOverstayAlertSMS(
      entry.driverPhone,
      entry.ticketId,
      entry.additionalCharge
    );
  }
}

/**
 * Send payment receipt notification
 */
export async function notifyPaymentReceipt(payment: {
  branchId: string;
  driverPhone: string;
  receiptNumber: string;
  amount: number;
  paymentMethod: string;
  reference: string;
}): Promise<void> {
  const [whatsappEnabled, smsEnabled] = await Promise.all([
    isFeatureEnabled("WHATSAPP_NOTIFICATIONS"),
    isFeatureEnabled("SMS_NOTIFICATIONS"),
  ]);

  if (whatsappEnabled) {
    await sendPaymentReceipt(
      payment.driverPhone,
      payment.receiptNumber,
      payment.amount,
      payment.paymentMethod,
      payment.reference
    );

    await db.notificationLog.create({
      data: {
        branchId: payment.branchId,
        type: "RECEIPT",
        channel: "WHATSAPP",
        recipient: payment.driverPhone,
        message: `Payment receipt: ${payment.receiptNumber}`,
        status: "SENT",
        sentAt: new Date(),
      },
    });
  }

  if (smsEnabled) {
    await sendPaymentReceiptSMS(
      payment.driverPhone,
      payment.receiptNumber,
      payment.amount
    );
  }
}
