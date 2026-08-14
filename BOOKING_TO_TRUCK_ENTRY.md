# Booking to Truck Entry Workflow

## Overview
This document explains how online bookings are linked to truck entries when customers arrive at the gate.

## Database Relationship

### Schema
```prisma
model Booking {
  id            String       @id @default(cuid())
  reference     String       @unique @default(cuid())
  // ... other fields
  truckEntry    TruckEntry?  // One-to-one relationship
}

model TruckEntry {
  id            String      @id @default(cuid())
  ticketId      String      @unique @default(cuid())
  bookingId     String?     @unique
  booking       Booking?    @relation(fields: [bookingId], references: [id])
  // ... other fields
}
```

### Key Points
- **One-to-One Relationship**: Each booking can have at most one truck entry
- **Optional Link**: `bookingId` is optional on `TruckEntry` (walk-ins don't have bookings)
- **Unique Constraint**: A booking can only be converted to one truck entry

## Workflow

### 1. Customer Books Online
1. Customer visits `/book` page
2. Fills out booking form with:
   - Branch selection
   - Service type (Parking/Lodging/Both)
   - Vehicle details (plate number)
   - Driver details (name, phone)
   - Check-in and check-out dates
3. Chooses payment option:
   - **Pay at Gate**: Booking created with status `PENDING`, no payment required
   - **Pay Online Now**: Redirected to Paystack for payment
4. Receives booking reference (e.g., `BK2A3B4C`)
5. SMS confirmation sent with reference

### 2. Customer Arrives at Gate
1. Customer presents booking reference to gate staff
2. Staff searches for booking in dashboard:
   - Go to **Bookings** page
   - Search by reference, plate number, or phone
3. Staff views booking details:
   - Booking reference
   - Vehicle and driver info
   - Estimated cost
   - Payment status (paid/unpaid)

### 3. Converting Booking to Truck Entry
When creating a truck entry, staff can link it to a booking:

**Option A: Manual Entry with Booking Lookup**
1. Go to **New Truck Entry** page
2. Enter booking reference in the "Booking Reference" field
3. Click "Lookup" button
4. System auto-fills:
   - Plate number
   - Driver name
   - Driver phone
   - Company (if provided)
5. Staff completes remaining fields:
   - Duration (hours or days based on branch rate type)
   - Parking spot
   - Purpose
6. Click "Record Entry"
7. System creates `TruckEntry` with `bookingId` set

**Option B: Direct from Booking Page**
1. View booking details
2. Click "Check In" or "Create Entry" button
3. System creates truck entry with booking data pre-filled
4. Booking status updated to `ACTIVE`

### 4. What Happens When Linked
When a truck entry is created with a `bookingId`:

```typescript
// In createTruckEntry function
if (input.bookingId) {
  await db.booking.update({
    where: { id: input.bookingId },
    data: {
      status: "ACTIVE",
      // Payments from booking are linked to truck entry
    },
  });
}
```

**Benefits:**
- ✅ Booking status automatically updated to `ACTIVE`
- ✅ Pre-paid amounts from booking are tracked
- ✅ Customer history maintained (booking → entry → exit)
- ✅ Reporting can show conversion rate (bookings → actual arrivals)

### 5. Payment Handling

**Scenario A: Customer Paid Online**
- Booking has `paidAmount > 0`
- When truck entry created, payment records linked via `bookingId`
- Customer doesn't need to pay again (unless overstay)

**Scenario B: Customer Chose "Pay at Gate"**
- Booking has `paidAmount = 0`, `balanceDue = estimatedCost`
- When truck entry created, charges calculated based on actual duration
- Customer pays at gate or on exit
- Payment linked to both booking and truck entry

**Scenario C: Customer No-Show**
- Booking remains in `PENDING` or `CONFIRMED` status
- Never converted to truck entry
- Can be cancelled by staff

### 6. Exit Process
When truck exits:
1. Staff processes exit via ticket ID
2. System calculates:
   - Actual duration
   - Total charges (including overstay if applicable)
   - Balance due (total - paid amount)
3. If balance due > 0, customer pays
4. Truck entry status → `EXITED`
5. Booking status → `COMPLETED` (if linked)

## ID Formats

### New Short IDs (Implemented)
- **Booking Reference**: `BKxxxxxx` (e.g., `BK2A3B4C`) - 8 characters
- **Ticket ID**: `YYMMDDxxxx` (e.g., `260128A1B2`) - 10 characters
  - Format: Date + 4 random chars
  - Example: `260128A1B2` = January 28, 2026, random: A1B2

### Old Long IDs (Legacy)
- Used `cuid()` which generates 25-character IDs
- Example: `clxyz123456789abcdefghijk`
- **Problem**: Too long for SMS, hard to communicate verbally

## Code References

### Key Functions
- **Create Booking**: `/lib/actions/bookings.ts` → `createPublicBooking()`
- **Create Truck Entry**: `/lib/actions/trucks.ts` → `createTruckEntry()`
- **Booking Lookup**: `/lib/actions/bookings.ts` → `getBookingByReference()`
- **ID Generation**: `/lib/utils/id-generator.ts`

### Key Components
- **Booking Form**: `/components/client/booking-form.tsx`
- **Truck Entry Form**: `/components/client/truck-entry-form.tsx`
- **Booking Lookup**: Built into truck entry form

## Best Practices

### For Staff
1. ✅ Always ask customers if they have a booking reference
2. ✅ Use booking lookup to auto-fill entry forms
3. ✅ Verify plate number matches booking
4. ✅ Check payment status before allowing entry

### For Developers
1. ✅ Always set `bookingId` when creating entry from booking
2. ✅ Update booking status when entry is created
3. ✅ Link payments to both booking and truck entry
4. ✅ Handle edge cases (booking not found, already used, etc.)

## Future Enhancements
- [ ] QR code on booking confirmation for faster check-in
- [ ] Mobile app for drivers to check booking status
- [ ] Automatic entry creation when booking is confirmed
- [ ] SMS reminder before check-in date
- [ ] Integration with gate camera for plate recognition
