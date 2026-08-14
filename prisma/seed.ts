/**
 * Database Seed Script
 * Creates initial data for the Yardex system
 */

import { PrismaClient, UserRole } from "../lib/generated/prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const DEMO_PASSWORD = "Yardex@22424620";

async function upsertCredentialUser(params: {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  branchId?: string | null;
  password: string;
}) {
  const hashedPassword = await bcrypt.hash(params.password, 10);

  const user = await prisma.user.upsert({
    where: { email: params.email },
    update: {
      name: params.name,
      role: params.role,
      branchId: params.branchId ?? null,
      isActive: true,
      emailVerified: true,
    },
    create: {
      id: params.id,
      name: params.name,
      email: params.email,
      role: params.role,
      branchId: params.branchId ?? null,
      isActive: true,
      emailVerified: true,
    },
  });

  const existingAccount = await prisma.account.findFirst({
    where: {
      userId: user.id,
      providerId: "credential",
    },
  });

  if (existingAccount) {
    await prisma.account.update({
      where: { id: existingAccount.id },
      data: { password: hashedPassword },
    });
  } else {
    await prisma.account.create({
      data: {
        userId: user.id,
        accountId: user.id,
        providerId: "credential",
        password: hashedPassword,
      },
    });
  }

  return user;
}

async function main() {
  console.log("🌱 Seeding database...");

  const accra = await prisma.branch.upsert({
    where: { id: "branch-accra" },
    update: {},
    create: {
      id: "branch-accra",
      name: "Accra Main Terminal",
      location: "Tema, Greater Accra",
      address: "123 Industrial Road, Tema",
      phone: "+233 20 123 4567",
      email: "accra@yardex.demo",
      parkingCapacity: 100,
      lodgingCapacity: 30,
      parkingRate: 25.0,
      lodgingRate: 60.0,
      overstayMultiplier: 1.5,
    },
  });

  const kumasi = await prisma.branch.upsert({
    where: { id: "branch-kumasi" },
    update: {},
    create: {
      id: "branch-kumasi",
      name: "Kumasi Terminal",
      location: "Suame, Ashanti Region",
      address: "45 Highway Road, Suame",
      phone: "+233 20 234 5678",
      email: "kumasi@yardex.demo",
      parkingCapacity: 75,
      lodgingCapacity: 20,
      parkingRate: 20.0,
      lodgingRate: 50.0,
      overstayMultiplier: 1.5,
    },
  });

  const takoradi = await prisma.branch.upsert({
    where: { id: "branch-takoradi" },
    update: {},
    create: {
      id: "branch-takoradi",
      name: "Takoradi Port Terminal",
      location: "Takoradi, Western Region",
      address: "Port Road, Takoradi",
      phone: "+233 20 345 6789",
      email: "takoradi@yardex.demo",
      parkingCapacity: 50,
      lodgingCapacity: 15,
      parkingRate: 22.0,
      lodgingRate: 55.0,
      overstayMultiplier: 1.5,
    },
  });

  console.log("✅ Branches created:", accra.name, kumasi.name, takoradi.name);

  const roomsData = [
    ...Array.from({ length: 10 }, (_, i) => ({
      branchId: accra.id,
      roomNumber: `A${String(i + 1).padStart(2, "0")}`,
      floor: Math.floor(i / 5) + 1,
      capacity: 1,
      rate: 60.0,
      amenities: ["AC", "TV", "WiFi"],
    })),
    ...Array.from({ length: 8 }, (_, i) => ({
      branchId: kumasi.id,
      roomNumber: `K${String(i + 1).padStart(2, "0")}`,
      floor: Math.floor(i / 4) + 1,
      capacity: 1,
      rate: 50.0,
      amenities: ["Fan", "TV"],
    })),
    ...Array.from({ length: 6 }, (_, i) => ({
      branchId: takoradi.id,
      roomNumber: `T${String(i + 1).padStart(2, "0")}`,
      floor: 1,
      capacity: 1,
      rate: 55.0,
      amenities: ["AC", "TV"],
    })),
  ];

  for (const room of roomsData) {
    await prisma.room.upsert({
      where: {
        branchId_roomNumber: {
          branchId: room.branchId,
          roomNumber: room.roomNumber,
        },
      },
      update: {},
      create: room,
    });
  }

  console.log("✅ Rooms created:", roomsData.length, "rooms");

  const pricingRules = [
    {
      branchId: accra.id,
      name: "Standard Parking",
      serviceType: "PARKING" as const,
      baseRate: 25.0,
      hourlyRate: 25.0,
      dailyRate: 200.0,
      weeklyRate: 1200.0,
    },
    {
      branchId: accra.id,
      name: "Standard Lodging",
      serviceType: "LODGING" as const,
      baseRate: 60.0,
      dailyRate: 60.0,
      weeklyRate: 350.0,
    },
    {
      branchId: kumasi.id,
      name: "Standard Parking",
      serviceType: "PARKING" as const,
      baseRate: 20.0,
      hourlyRate: 20.0,
      dailyRate: 160.0,
      weeklyRate: 1000.0,
    },
    {
      branchId: kumasi.id,
      name: "Standard Lodging",
      serviceType: "LODGING" as const,
      baseRate: 50.0,
      dailyRate: 50.0,
      weeklyRate: 300.0,
    },
  ];

  for (const rule of pricingRules) {
    const existing = await prisma.pricingRule.findFirst({
      where: { branchId: rule.branchId, name: rule.name },
    });
    if (!existing) {
      await prisma.pricingRule.create({ data: rule });
    }
  }

  console.log("✅ Pricing rules created");

  const demoUsers = [
    {
      id: "user-exam-admin",
      name: "Super Admin",
      email: "admin@yardex.demo",
      role: "SUPER_ADMIN" as const,
      branchId: null,
    },
    {
      id: "user-exam-manager",
      name: "Branch Manager",
      email: "manager@yardex.demo",
      role: "BRANCH_MANAGER" as const,
      branchId: accra.id,
    },
    {
      id: "user-exam-gate",
      name: "Gate Officer",
      email: "gate@yardex.demo",
      role: "GATE_OFFICER" as const,
      branchId: accra.id,
    },
    {
      id: "user-exam-accountant",
      name: "Accountant",
      email: "accountant@yardex.demo",
      role: "ACCOUNTANT" as const,
      branchId: accra.id,
    },
  ];

  for (const demoUser of demoUsers) {
    await upsertCredentialUser({
      ...demoUser,
      password: DEMO_PASSWORD,
    });
  }

  console.log("✅ Demo users created (password for all):", DEMO_PASSWORD);
  for (const demoUser of demoUsers) {
    console.log(`   ${demoUser.role}: ${demoUser.email}`);
  }

  const demoDriver = await prisma.driver.upsert({
    where: {
      phone_branchId: {
        phone: "+233241234567",
        branchId: accra.id,
      },
    },
    update: {},
    create: {
      branchId: accra.id,
      name: "Kwame Mensah",
      phone: "+233241234567",
      company: "Demo Logistics Ltd",
    },
  });

  const checkIn = new Date();
  const checkOut = new Date(checkIn.getTime() + 48 * 60 * 60 * 1000);

  await prisma.booking.upsert({
    where: { reference: "BKDEMO01" },
    update: {},
    create: {
      reference: "BKDEMO01",
      branchId: accra.id,
      driverId: demoDriver.id,
      bookingType: "ONLINE",
      serviceType: "PARKING",
      status: "CONFIRMED",
      plateNumber: "GR-1234-20",
      driverName: demoDriver.name,
      driverPhone: demoDriver.phone,
      company: demoDriver.company,
      checkInDate: checkIn,
      checkOutDate: checkOut,
      estimatedCost: 200,
      balanceDue: 200,
    },
  });

  const expectedExit = new Date(Date.now() + 24 * 60 * 60 * 1000);

  await prisma.truckEntry.upsert({
    where: { ticketId: "260813DEMO" },
    update: {},
    create: {
      ticketId: "260813DEMO",
      branchId: accra.id,
      driverId: demoDriver.id,
      plateNumber: "GR-5678-21",
      driverName: demoDriver.name,
      driverPhone: demoDriver.phone,
      company: "Demo Logistics Ltd",
      status: "ACTIVE",
      expectedExit,
      totalCharge: 50,
      parkingSpot: "A-12",
    },
  });

  console.log("✅ Demo booking (BKDEMO01) and active truck entry (260813DEMO) created");
  console.log("");
  console.log("🎉 Database seeded successfully!");
  console.log("");
}

main()
  .catch((e) => {
    console.error("❌ Seed failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
