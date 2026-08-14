"use server";

/**
 * WhatsApp Bot Handler
 * Manages booking conversations via WhatsApp
 */

import { db } from "@/lib/db";
import { sendWhatsApp, logWhatsAppMessage } from "@/lib/services/whatsapp";
import { calculateCharges } from "@/lib/services/payment";
import { getLockManager, MessagePriority } from "@/lib/services/whatsapp-queue";
import { WHATSAPP_COMMANDS, WHATSAPP_MESSAGES, CURRENCY_SYMBOL } from "@/lib/constants";
import type { ServiceType } from "@/lib/generated/prisma/client";
import type { WhatsAppBotState, WhatsAppBotStateData, WhatsAppIncomingMessage } from "@/lib/types";

interface BotResponse {
  message: string;
  newState: WhatsAppBotState;
  stateData?: WhatsAppBotStateData;
}

/**
 * Process incoming WhatsApp message
 * Uses conversation lock to prevent race conditions with concurrent messages
 */
export async function processWhatsAppMessage(
  incoming: WhatsAppIncomingMessage
): Promise<{ success: boolean; response?: string; queued?: boolean }> {
  const phone = incoming.from;
  
  // Acquire lock for this conversation to prevent race conditions
  const lockManager = getLockManager();
  const releaseLock = await lockManager.acquire(phone);

  try {
    const message = incoming.message.trim().toUpperCase();

    // Get or create conversation
    let conversation = await db.whatsAppConversation.findUnique({
      where: { phoneNumber: phone },
    });

    if (!conversation) {
      conversation = await db.whatsAppConversation.create({
        data: {
          phoneNumber: phone,
          currentState: "IDLE",
        },
      });
    }

    // Log incoming message
    await logWhatsAppMessage(conversation.id, "INBOUND", incoming.message, incoming.messageId);

    // Process message based on current state
    const state = conversation.currentState as WhatsAppBotState;
    const stateData = (conversation.stateData as WhatsAppBotStateData) || {};

    let response: BotResponse;

    // Handle global commands first
    if (message === WHATSAPP_COMMANDS.HELP) {
      response = { message: WHATSAPP_MESSAGES.HELP, newState: state, stateData };
    } else if (message === WHATSAPP_COMMANDS.BOOK) {
      response = handleBookCommand();
    } else if (message.startsWith(WHATSAPP_COMMANDS.STATUS)) {
      response = await handleStatusCommand(message);
    } else if (message.startsWith(WHATSAPP_COMMANDS.CANCEL)) {
      response = await handleCancelCommand(message, phone);
    } else if (message === WHATSAPP_COMMANDS.PAY) {
      response = await handlePayCommand(stateData);
    } else {
      // Process based on conversation state
      response = await processStateMessage(state, stateData, message, phone);
    }

    // Update conversation state
    await db.whatsAppConversation.update({
      where: { id: conversation.id },
      data: {
        currentState: response.newState,
        stateData: response.stateData as object,
        lastMessage: incoming.message,
        lastMessageAt: new Date(),
      },
    });

    // Determine message priority based on state
    const priority = getMessagePriority(response.newState);

    // Send response via queue
    const result = await sendWhatsApp({ 
      to: phone, 
      message: response.message,
      priority,
      conversationId: conversation.id,
    });

    // Log outgoing message
    await logWhatsAppMessage(
      conversation.id, 
      "OUTBOUND", 
      response.message, 
      result.messageId || result.queueId
    );

    return { 
      success: true, 
      response: response.message,
      queued: result.queued,
    };
  } catch (error) {
    console.error("[WhatsApp Bot] Error:", error);
    return { success: false };
  } finally {
    // Always release the lock
    releaseLock();
  }
}

/**
 * Determine message priority based on conversation state
 */
function getMessagePriority(state: WhatsAppBotState): MessagePriority {
  switch (state) {
    case "AWAITING_PAYMENT":
      return MessagePriority.HIGH; // Payment-related messages are high priority
    case "IDLE":
      return MessagePriority.LOW; // Idle responses can be delayed
    default:
      return MessagePriority.NORMAL;
  }
}

/**
 * Handle BOOK command
 */
function handleBookCommand(): BotResponse {
  return {
    message: WHATSAPP_MESSAGES.WELCOME,
    newState: "AWAITING_SERVICE",
    stateData: {},
  };
}

/**
 * Handle STATUS command
 */
async function handleStatusCommand(message: string): Promise<BotResponse> {
  const parts = message.split(" ");
  if (parts.length < 2) {
    return {
      message: "Please provide a booking reference. Example: STATUS BK-ABC123",
      newState: "IDLE",
    };
  }

  const reference = parts[1];
  const booking = await db.booking.findFirst({
    where: { reference: { contains: reference, mode: "insensitive" } },
    include: { branch: { select: { name: true } } },
  });

  if (!booking) {
    return {
      message: "Booking not found. Please check the reference and try again.",
      newState: "IDLE",
    };
  }

  const statusMessage = `📋 Booking Status

Reference: ${booking.reference}
Status: ${booking.status}
Branch: ${booking.branch.name}
Check-in: ${booking.checkInDate.toLocaleDateString()}
Amount: ${CURRENCY_SYMBOL}${booking.estimatedCost.toFixed(2)}
Paid: ${CURRENCY_SYMBOL}${booking.paidAmount.toFixed(2)}
Balance: ${CURRENCY_SYMBOL}${booking.balanceDue.toFixed(2)}`;

  return { message: statusMessage, newState: "IDLE" };
}

/**
 * Handle CANCEL command
 */
async function handleCancelCommand(message: string, phone: string): Promise<BotResponse> {
  const parts = message.split(" ");
  if (parts.length < 2) {
    return {
      message: "Please provide a booking reference. Example: CANCEL BK-ABC123",
      newState: "IDLE",
    };
  }

  const reference = parts[1];
  const booking = await db.booking.findFirst({
    where: {
      reference: { contains: reference, mode: "insensitive" },
      driverPhone: { contains: phone.slice(-9) },
    },
  });

  if (!booking) {
    return {
      message: "Booking not found or you don't have permission to cancel it.",
      newState: "IDLE",
    };
  }

  if (booking.status === "ACTIVE" || booking.status === "COMPLETED") {
    return {
      message: "Cannot cancel an active or completed booking.",
      newState: "IDLE",
    };
  }

  await db.booking.update({
    where: { id: booking.id },
    data: { status: "CANCELLED" },
  });

  return {
    message: `✅ Booking ${booking.reference} has been cancelled.`,
    newState: "IDLE",
  };
}

/**
 * Handle PAY command
 */
async function handlePayCommand(stateData: WhatsAppBotStateData): Promise<BotResponse> {
  if (!stateData.bookingId) {
    return {
      message: "No pending payment found. Please make a booking first.",
      newState: "IDLE",
    };
  }

  const booking = await db.booking.findUnique({
    where: { id: stateData.bookingId },
  });

  if (!booking) {
    return {
      message: "Booking not found. Please try again.",
      newState: "IDLE",
    };
  }

  // In a real implementation, this would check payment status from the provider
  // For now, we'll simulate successful payment
  await db.booking.update({
    where: { id: booking.id },
    data: {
      status: "CONFIRMED",
      paidAmount: booking.estimatedCost,
      balanceDue: 0,
    },
  });

  return {
    message: WHATSAPP_MESSAGES.BOOKING_CONFIRMED(booking.reference, booking.estimatedCost),
    newState: "IDLE",
    stateData: {},
  };
}

/**
 * Process message based on current conversation state
 */
async function processStateMessage(
  state: WhatsAppBotState,
  stateData: WhatsAppBotStateData,
  message: string,
  phone: string
): Promise<BotResponse> {
  switch (state) {
    case "IDLE":
      return {
        message: WHATSAPP_MESSAGES.INVALID_COMMAND,
        newState: "IDLE",
      };

    case "AWAITING_SERVICE":
      return handleServiceSelection(message, stateData);

    case "AWAITING_BRANCH":
      return await handleBranchSelection(message, stateData);

    case "AWAITING_PLATE":
      return handlePlateInput(message, stateData);

    case "AWAITING_PHONE":
      return handlePhoneInput(message, stateData, phone);

    case "AWAITING_DURATION":
      return await handleDurationInput(message, stateData);

    case "AWAITING_PAYMENT":
      return {
        message: WHATSAPP_MESSAGES.PAYMENT_INSTRUCTIONS(
          stateData.bookingId || "PENDING",
          stateData.estimatedCost || 0
        ),
        newState: "AWAITING_PAYMENT",
        stateData,
      };

    default:
      return {
        message: WHATSAPP_MESSAGES.ERROR,
        newState: "IDLE",
      };
  }
}

/**
 * Handle service type selection
 */
function handleServiceSelection(
  message: string,
  stateData: WhatsAppBotStateData
): BotResponse {
  let serviceType: ServiceType;

  switch (message) {
    case "1":
      serviceType = "PARKING";
      break;
    case "2":
      serviceType = "LODGING";
      break;
    case "3":
      serviceType = "BOTH";
      break;
    default:
      return {
        message: "Please select 1, 2, or 3.",
        newState: "AWAITING_SERVICE",
        stateData,
      };
  }

  return {
    message: WHATSAPP_MESSAGES.ASK_PLATE,
    newState: "AWAITING_PLATE",
    stateData: { ...stateData, serviceType },
  };
}

/**
 * Handle plate number input
 */
function handlePlateInput(
  message: string,
  stateData: WhatsAppBotStateData
): BotResponse {
  const plateNumber = message.replace(/\s/g, "").toUpperCase();

  if (plateNumber.length < 4) {
    return {
      message: "Invalid plate number. Please enter a valid plate number:",
      newState: "AWAITING_PLATE",
      stateData,
    };
  }

  return {
    message: WHATSAPP_MESSAGES.ASK_PHONE,
    newState: "AWAITING_PHONE",
    stateData: { ...stateData, plateNumber },
  };
}

/**
 * Handle phone input
 */
async function handlePhoneInput(
  message: string,
  stateData: WhatsAppBotStateData,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  _senderPhone: string
): Promise<BotResponse> {
  const phone = message.replace(/\D/g, "");

  if (phone.length < 9) {
    return {
      message: "Invalid phone number. Please enter a valid phone number:",
      newState: "AWAITING_PHONE",
      stateData,
    };
  }

  // Get available branches
  const branches = await db.branch.findMany({
    where: { isActive: true },
    select: { id: true, name: true, location: true },
    orderBy: { name: "asc" },
  });

  const branchList = branches
    .map((b, i) => `${i + 1}. ${b.name} (${b.location})`)
    .join("\n");

  return {
    message: `${WHATSAPP_MESSAGES.ASK_BRANCH}\n\n${branchList}`,
    newState: "AWAITING_BRANCH",
    stateData: { ...stateData, phone },
  };
}

/**
 * Handle branch selection
 */
async function handleBranchSelection(
  message: string,
  stateData: WhatsAppBotStateData
): Promise<BotResponse> {
  const selection = parseInt(message, 10);

  const branches = await db.branch.findMany({
    where: { isActive: true },
    orderBy: { name: "asc" },
  });

  if (isNaN(selection) || selection < 1 || selection > branches.length) {
    return {
      message: `Please select a number between 1 and ${branches.length}`,
      newState: "AWAITING_BRANCH",
      stateData,
    };
  }

  const branch = branches[selection - 1];

  return {
    message: WHATSAPP_MESSAGES.ASK_DURATION,
    newState: "AWAITING_DURATION",
    stateData: { ...stateData, branchId: branch.id },
  };
}

/**
 * Handle duration input and create booking
 */
async function handleDurationInput(
  message: string,
  stateData: WhatsAppBotStateData
): Promise<BotResponse> {
  const duration = parseInt(message, 10);

  if (isNaN(duration) || duration < 1 || duration > 168) {
    return {
      message: "Please enter a valid duration (1-168 hours/nights):",
      newState: "AWAITING_DURATION",
      stateData,
    };
  }

  try {
    const { branchId, serviceType, plateNumber, phone } = stateData;

    if (!branchId || !serviceType || !plateNumber || !phone) {
      return {
        message: WHATSAPP_MESSAGES.ERROR,
        newState: "IDLE",
      };
    }

    // Calculate charges
    const charges = await calculateCharges(
      branchId,
      serviceType,
      serviceType === "LODGING" ? duration * 24 : duration,
      serviceType === "LODGING" ? duration : 0
    );

    // Get or create driver
    let driver = await db.driver.findFirst({
      where: { phone, branchId },
    });

    if (!driver) {
      driver = await db.driver.create({
        data: {
          branchId,
          name: "WhatsApp User",
          phone,
        },
      });
    }

    // Create booking
    const checkInDate = new Date();
    const checkOutDate = new Date();
    if (serviceType === "LODGING") {
      checkOutDate.setDate(checkOutDate.getDate() + duration);
    } else {
      checkOutDate.setHours(checkOutDate.getHours() + duration);
    }

    const booking = await db.booking.create({
      data: {
        branchId,
        driverId: driver.id,
        bookingType: "WHATSAPP",
        serviceType,
        plateNumber,
        driverName: driver.name,
        driverPhone: phone,
        checkInDate,
        checkOutDate,
        estimatedCost: charges.total,
        balanceDue: charges.total,
        status: "PENDING",
      },
      include: { branch: { select: { name: true } } },
    });

    return {
      message: WHATSAPP_MESSAGES.PAYMENT_INSTRUCTIONS(booking.reference, charges.total),
      newState: "AWAITING_PAYMENT",
      stateData: {
        ...stateData,
        bookingId: booking.id,
        estimatedCost: charges.total,
        duration,
      },
    };
  } catch (error) {
    console.error("[WhatsApp Bot] Booking creation error:", error);
    return {
      message: WHATSAPP_MESSAGES.ERROR,
      newState: "IDLE",
    };
  }
}

/**
 * Reset conversation state
 */
export async function resetConversation(phone: string): Promise<void> {
  await db.whatsAppConversation.upsert({
    where: { phoneNumber: phone },
    update: {
      currentState: "IDLE",
      stateData: {},
    },
    create: {
      phoneNumber: phone,
      currentState: "IDLE",
    },
  });
}
