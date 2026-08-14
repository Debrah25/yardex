# Lodging Bookings Guide

## Overview
This guide explains how lodging bookings work in the system, including parking+lodging combinations and lodging-only bookings.

---

## Service Types

The system supports three service types:

### 1. **PARKING** (Parking Only)
- Truck parking space only
- No room assignment
- Charged based on `parkingRate` (per hour or per day)
- Driver stays in truck or makes own accommodation

### 2. **LODGING** (Lodging Only)
- Driver accommodation only
- Room assignment required
- Charged based on `lodgingRate` (per night)
- No truck parking included
- Use case: Driver arrives without truck, needs rest

### 3. **BOTH** (Parking + Lodging)
- Truck parking + driver accommodation
- Room assignment required
- Charged: `parkingRate` + `lodgingRate`
- Most common for long-haul drivers

---

## How Charges Are Calculated

### Parking Charges
```typescript
if (serviceType === "PARKING" || serviceType === "BOTH") {
  if (branch.parkingRateType === "PER_DAY") {
    const days = Math.ceil(durationHours / 24);
    parkingCharge = branch.parkingRate * days;
  } else {
    parkingCharge = branch.parkingRate * durationHours;
  }
}
```

**Example (Per Day):**
- Rate: ₵30/day
- Duration: 3 days
- Charge: ₵30 × 3 = ₵90

**Example (Per Hour):**
- Rate: ₵5/hour
- Duration: 24 hours
- Charge: ₵5 × 24 = ₵120

### Lodging Charges
```typescript
if (serviceType === "LODGING" || serviceType === "BOTH") {
  const nights = Math.ceil(durationHours / 24);
  lodgingCharge = branch.lodgingRate * nights;
}
```

**Example:**
- Rate: ₵60/night
- Duration: 2 nights
- Charge: ₵60 × 2 = ₵120

### Combined Charges (BOTH)
```typescript
totalCharge = parkingCharge + lodgingCharge;
```

**Example:**
- Parking: ₵30/day × 2 days = ₵60
- Lodging: ₵60/night × 2 nights = ₵120
- **Total: ₵180**

---

## Room Assignment

### When Rooms Are Required
- Service type is `LODGING` or `BOTH`
- Room must be available and not occupied
- Room assignment happens during booking or check-in

### Room Selection Flow

**Online Booking:**
1. Customer selects service type
2. If `LODGING` or `BOTH`, room selection appears
3. System shows available rooms for selected dates
4. Customer picks a room
5. `roomId` saved with booking

**Dashboard Booking:**
1. Staff selects service type
2. If `LODGING` or `BOTH`, room dropdown appears
3. Staff assigns available room
4. `roomId` saved with booking

### Room Availability Check
```typescript
// Get available rooms for date range
const availableRooms = await db.room.findMany({
  where: {
    branchId: selectedBranch.id,
    status: "AVAILABLE",
    NOT: {
      bookings: {
        some: {
          OR: [
            {
              checkInDate: { lte: checkOutDate },
              checkOutDate: { gte: checkInDate },
            },
          ],
          status: { in: ["PENDING", "CONFIRMED", "ACTIVE"] },
        },
      },
    },
  },
});
```

---

## Database Schema

### Booking Model
```prisma
model Booking {
  id            String       @id @default(cuid())
  reference     String       @unique
  branchId      String
  branch        Branch       @relation(fields: [branchId], references: [id])
  
  serviceType   ServiceType  // PARKING, LODGING, or BOTH
  
  roomId        String?      // Required if LODGING or BOTH
  room          Room?        @relation(fields: [roomId], references: [id])
  
  checkInDate   DateTime
  checkOutDate  DateTime
  estimatedCost Float        // Parking + Lodging charges
  
  // ... other fields
}
```

### Room Model
```prisma
model Room {
  id          String    @id @default(cuid())
  branchId    String
  branch      Branch    @relation(fields: [branchId], references: [id])
  
  roomNumber  String    // e.g., "101", "A-12"
  rate        Float     // Per night rate (can override branch lodgingRate)
  capacity    Int       // Number of beds
  status      RoomStatus // AVAILABLE, OCCUPIED, MAINTENANCE
  
  bookings    Booking[]
  lodgingEntries LodgingEntry[]
}
```

---

## Workflow Examples

### Example 1: Parking Only
**Scenario:** Driver parks truck for 6 hours, sleeps in cab

1. **Booking:**
   - Service Type: `PARKING`
   - Duration: 6 hours
   - Room: Not required
   - Charge: ₵5/hr × 6 = ₵30

2. **Check-in:**
   - Creates `TruckEntry` only
   - No `LodgingEntry` created
   - Parking spot assigned

3. **Check-out:**
   - Calculate parking charges
   - Process payment
   - Release parking spot

---

### Example 2: Lodging Only
**Scenario:** Driver arrives by taxi, needs rest before picking up truck

1. **Booking:**
   - Service Type: `LODGING`
   - Duration: 1 night
   - Room: Room 101 assigned
   - Charge: ₵60/night × 1 = ₵60

2. **Check-in:**
   - Creates `LodgingEntry` only
   - No `TruckEntry` created
   - Room marked as `OCCUPIED`

3. **Check-out:**
   - Calculate lodging charges
   - Process payment
   - Release room

---

### Example 3: Parking + Lodging (BOTH)
**Scenario:** Long-haul driver parks truck and needs accommodation

1. **Booking:**
   - Service Type: `BOTH`
   - Duration: 2 days/nights
   - Room: Room 102 assigned
   - Parking: ₵30/day × 2 = ₵60
   - Lodging: ₵60/night × 2 = ₵120
   - **Total: ₵180**

2. **Check-in:**
   - Creates `TruckEntry` (parking spot assigned)
   - Creates `LodgingEntry` (room assigned)
   - Both linked to same booking
   - Room marked as `OCCUPIED`

3. **Check-out:**
   - Calculate total charges (parking + lodging)
   - Handle overstay if applicable
   - Process payment
   - Release parking spot and room

---

## Check-in Process for Different Service Types

### Parking Only
```typescript
if (serviceType === "PARKING") {
  // Create truck entry only
  const truckEntry = await createTruckEntry({
    bookingId,
    plateNumber,
    parkingSpot,
    // ... other fields
  });
}
```

### Lodging Only
```typescript
if (serviceType === "LODGING") {
  // Create lodging entry only
  const lodgingEntry = await createLodgingEntry({
    bookingId,
    roomId,
    guestName: driverName,
    // ... other fields
  });
}
```

### Both (Parking + Lodging)
```typescript
if (serviceType === "BOTH") {
  // Create both entries
  const [truckEntry, lodgingEntry] = await Promise.all([
    createTruckEntry({
      bookingId,
      plateNumber,
      parkingSpot,
    }),
    createLodgingEntry({
      bookingId,
      roomId,
      guestName: driverName,
    }),
  ]);
}
```

---

## Current Implementation Status

### ✅ Fully Implemented
- Booking creation with service type selection
- Charge calculation for all service types
- Room selection in booking form (when applicable)
- Booking reference generation
- Payment tracking (online and at-gate)
- **Check-in for PARKING**: Creates `TruckEntry` with parking spot
- **Check-in for LODGING**: Creates `Lodging` entry with room assignment
- **Check-in for BOTH**: Creates both `TruckEntry` and `Lodging` entries
- Room availability checking for date ranges
- Room status updates (AVAILABLE → OCCUPIED on check-in)
- Lodging check-out process (releases room)

### 📋 Future Enhancements
1. Combined check-out for BOTH service type (single action)
2. Overstay calculation for lodging
3. Room cleaning status tracking

---

## Code References

### Key Files
- **Booking Form**: `/components/client/booking-form.tsx`
- **Booking Actions**: `/lib/actions/bookings.ts`
- **Check-in Dialog**: `/components/client/booking-check-in-dialog.tsx`
- **Charge Calculation**: `/lib/services/payment.ts` → `calculateCharges()`

### Key Functions
```typescript
// Calculate charges based on service type
calculateCharges(branchId, serviceType, durationHours, nights)

// Create booking with room assignment
createPublicBooking({ serviceType, roomId, ... })

// Check in booking (currently parking only)
checkInBooking(bookingId, parkingSpot)
```

---

## Best Practices

### For Staff
1. ✅ Always verify service type before check-in
2. ✅ Confirm room availability for lodging bookings
3. ✅ Assign parking spot for parking/both bookings
4. ✅ Check payment status before allowing entry
5. ✅ Verify room condition before assigning

### For Developers
1. ✅ Always validate `roomId` when service type requires it
2. ✅ Check room availability before booking
3. ✅ Update room status on check-in/check-out
4. ✅ Link both entries to booking when service type is BOTH
5. ✅ Calculate charges correctly based on service type

---

## Future Enhancements
- [ ] Room amenities tracking (AC, TV, WiFi, etc.)
- [ ] Room cleaning schedule
- [ ] Guest preferences (room type, floor, etc.)
- [ ] Multi-room bookings for groups
- [ ] Room upgrade options
- [ ] Housekeeping integration
- [ ] Room maintenance tracking
