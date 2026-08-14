"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { checkInBooking } from "@/lib/actions/bookings";
import { getAvailableRooms } from "@/lib/actions/lodging";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { LogIn, Loader2, Bed, Car } from "lucide-react";

interface Room {
  id: string;
  roomNumber: string;
  floor: number;
  rate: number;
  status: string;
}

interface BookingCheckInDialogProps {
  bookingId: string;
  bookingReference: string;
  plateNumber: string;
  status: string;
  serviceType: string;
  branchId: string;
  checkInDate: Date;
  checkOutDate: Date;
  existingRoomId?: string | null;
}

export function BookingCheckInDialog({
  bookingId,
  bookingReference,
  plateNumber,
  status,
  serviceType,
  branchId,
  checkInDate,
  checkOutDate,
  existingRoomId,
}: BookingCheckInDialogProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [parkingSpot, setParkingSpot] = useState("");
  const [selectedRoomId, setSelectedRoomId] = useState<string>(existingRoomId || "");
  const [availableRooms, setAvailableRooms] = useState<Room[]>([]);
  const [isLoadingRooms, setIsLoadingRooms] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const canCheckIn = status === "PENDING" || status === "CONFIRMED";
  const needsParking = serviceType === "PARKING" || serviceType === "BOTH";
  const needsLodging = serviceType === "LODGING" || serviceType === "BOTH";

  // Fetch available rooms when dialog opens and lodging is needed
  useEffect(() => {
    if (open && needsLodging && !existingRoomId) {
      setIsLoadingRooms(true);
      getAvailableRooms(branchId, new Date(checkInDate), new Date(checkOutDate))
        .then((rooms) => {
          setAvailableRooms(rooms as Room[]);
        })
        .catch((err) => {
          console.error("Failed to fetch rooms:", err);
          toast.error("Failed to load available rooms");
        })
        .finally(() => {
          setIsLoadingRooms(false);
        });
    }
  }, [open, needsLodging, branchId, checkInDate, checkOutDate, existingRoomId]);

  const handleCheckIn = async () => {
    // Validate room selection if needed
    if (needsLodging && !existingRoomId && !selectedRoomId) {
      toast.error("Please select a room for this booking");
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await checkInBooking(
        bookingId,
        needsParking ? parkingSpot || undefined : undefined,
        needsLodging ? (selectedRoomId || existingRoomId || undefined) : undefined
      );
      
      if (result.success) {
        toast.success(result.message || "Booking checked in successfully!");
        setOpen(false);
        router.refresh();
      } else {
        toast.error(result.error || "Failed to check in booking");
      }
    } catch (error) {
      toast.error("An unexpected error occurred");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!canCheckIn) {
    return null;
  }

  const getDescription = () => {
    if (serviceType === "PARKING") {
      return "Convert this booking to a truck entry and assign a parking spot.";
    } else if (serviceType === "LODGING") {
      return "Check in guest and assign a room.";
    } else {
      return "Check in truck and guest, assign parking spot and room.";
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="default">
          <LogIn className="mr-2 h-4 w-4" />
          Check In
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Check In Booking</DialogTitle>
          <DialogDescription>{getDescription()}</DialogDescription>
        </DialogHeader>
        
        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label>Booking Reference</Label>
            <Input value={bookingReference} disabled />
          </div>
          
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            {needsParking && <span className="flex items-center gap-1"><Car className="h-4 w-4" /> Parking</span>}
            {needsParking && needsLodging && <span>+</span>}
            {needsLodging && <span className="flex items-center gap-1"><Bed className="h-4 w-4" /> Lodging</span>}
          </div>

          {needsParking && (
            <>
              <div className="space-y-2">
                <Label>Plate Number</Label>
                <Input value={plateNumber} disabled />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="parkingSpot">Parking Spot (Optional)</Label>
                <Input
                  id="parkingSpot"
                  placeholder="e.g., A-12, B-5"
                  value={parkingSpot}
                  onChange={(e) => setParkingSpot(e.target.value)}
                />
              </div>
            </>
          )}

          {needsLodging && (
            <div className="space-y-2">
              <Label htmlFor="room">
                Room {existingRoomId ? "(Pre-selected)" : "*"}
              </Label>
              {existingRoomId ? (
                <Input value={`Room pre-assigned`} disabled />
              ) : isLoadingRooms ? (
                <div className="flex items-center gap-2 text-sm text-muted-foreground py-2">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Loading available rooms...
                </div>
              ) : availableRooms.length === 0 ? (
                <div className="text-sm text-red-500 py-2">
                  No rooms available for selected dates
                </div>
              ) : (
                <Select value={selectedRoomId} onValueChange={setSelectedRoomId}>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Select a room" />
                  </SelectTrigger>
                  <SelectContent>
                    {availableRooms.map((room) => (
                      <SelectItem key={room.id} value={room.id}>
                        Room {room.roomNumber} (Floor {room.floor}) - ₵{room.rate}/night
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button 
            onClick={handleCheckIn} 
            disabled={isSubmitting || (needsLodging && !existingRoomId && !selectedRoomId)}
          >
            {isSubmitting ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Checking In...
              </>
            ) : (
              "Check In"
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
