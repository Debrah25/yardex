"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  BedDouble,
  Plus,
  MoreVertical,
  Edit2,
  Wrench,
  CheckCircle,
  Loader2,
  Users,
  DoorOpen,
} from "lucide-react";
import { createRoom, updateRoom, updateRoomStatus } from "@/lib/actions/lodging";
import { CURRENCY_SYMBOL } from "@/lib/constants";
import { LodgingCheckoutDialog } from "./lodging-checkout-dialog";

interface Room {
  id: string;
  roomNumber: string;
  floor: number;
  capacity: number;
  rate: number;
  status: "AVAILABLE" | "OCCUPIED" | "MAINTENANCE";
  amenities: string[];
  branch: { id: string; name: string };
}

interface Lodging {
  id: string;
  branchId: string;
  guestName: string;
  guestPhone: string;
  checkIn: Date | string;
  expectedCheckOut: Date | string;
  nightsBooked: number;
  totalCharge: number;
  paidAmount: number;
  status: string;
  room: { id: string; roomNumber: string; floor: number };
  branch: { id: string; name: string };
}

interface Branch {
  id: string;
  name: string;
}

interface LodgingPageProps {
  rooms: Room[];
  lodgings: Lodging[];
  branches: Branch[];
  enabledPaymentMethods?: {
    cash: boolean;
    paystack: boolean;
  };
}

export function LodgingPage({ rooms, lodgings, branches, enabledPaymentMethods = { cash: false, paystack: true } }: LodgingPageProps) {
  const router = useRouter();
  const [roomModalOpen, setRoomModalOpen] = React.useState(false);
  const [editRoom, setEditRoom] = React.useState<Room | null>(null);
  const [loading, setLoading] = React.useState(false);
  const [activeTab, setActiveTab] = React.useState<"rooms" | "guests">("rooms");
  const [checkoutDialogOpen, setCheckoutDialogOpen] = React.useState(false);
  const [selectedLodging, setSelectedLodging] = React.useState<Lodging | null>(null);

  const handleAddRoom = () => {
    setEditRoom(null);
    setRoomModalOpen(true);
  };

  const handleEditRoom = (room: Room) => {
    setEditRoom(room);
    setRoomModalOpen(true);
  };

  const handleStatusChange = async (roomId: string, status: Room["status"]) => {
    setLoading(true);
    await updateRoomStatus(roomId, status);
    router.refresh();
    setLoading(false);
  };

  const handleOpenCheckout = (lodging: Lodging) => {
    setSelectedLodging(lodging);
    setCheckoutDialogOpen(true);
  };

  const handleSubmitRoom = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);

    const formData = new FormData(e.currentTarget);
    const data = {
      branchId: formData.get("branchId") as string,
      roomNumber: formData.get("roomNumber") as string,
      floor: parseInt(formData.get("floor") as string) || 1,
      capacity: parseInt(formData.get("capacity") as string) || 1,
      rate: parseFloat(formData.get("rate") as string),
      amenities: (formData.get("amenities") as string)?.split(",").map((a) => a.trim()).filter(Boolean) || [],
    };

    if (editRoom) {
      await updateRoom(editRoom.id, data);
    } else {
      await createRoom(data);
    }

    setRoomModalOpen(false);
    router.refresh();
    setLoading(false);
  };

  const statusColors = {
    AVAILABLE: "bg-emerald-100 text-emerald-700 border-emerald-200",
    OCCUPIED: "bg-blue-100 text-blue-700 border-blue-200",
    MAINTENANCE: "bg-amber-100 text-amber-700 border-amber-200",
  };

  const availableRooms = rooms.filter((r) => r.status === "AVAILABLE").length;
  const occupiedRooms = rooms.filter((r) => r.status === "OCCUPIED").length;

  return (
    <>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Lodging Management</h1>
            <p className="text-slate-500">Manage rooms and guest accommodations</p>
          </div>
          <Button onClick={handleAddRoom} className="gap-2">
            <Plus className="h-4 w-4" />
            Add Room
          </Button>
        </div>

        {/* Stats Cards */}
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-100">
                <BedDouble className="h-5 w-5 text-blue-600" />
              </div>
              <div>
                <p className="text-sm text-slate-500">Total Rooms</p>
                <p className="text-2xl font-bold text-slate-900">{rooms.length}</p>
              </div>
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-100">
                <DoorOpen className="h-5 w-5 text-emerald-600" />
              </div>
              <div>
                <p className="text-sm text-slate-500">Available</p>
                <p className="text-2xl font-bold text-emerald-600">{availableRooms}</p>
              </div>
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-100">
                <Users className="h-5 w-5 text-amber-600" />
              </div>
              <div>
                <p className="text-sm text-slate-500">Occupied</p>
                <p className="text-2xl font-bold text-amber-600">{occupiedRooms}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 rounded-lg bg-slate-100 p-1">
          <button
            onClick={() => setActiveTab("rooms")}
            className={`flex-1 rounded-md px-4 py-2 text-sm font-medium transition-colors ${
              activeTab === "rooms"
                ? "bg-white text-slate-900 shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Rooms ({rooms.length})
          </button>
          <button
            onClick={() => setActiveTab("guests")}
            className={`flex-1 rounded-md px-4 py-2 text-sm font-medium transition-colors ${
              activeTab === "guests"
                ? "bg-white text-slate-900 shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Current Guests ({lodgings.filter((l) => l.status === "ACTIVE").length})
          </button>
        </div>

        {/* Content */}
        {activeTab === "rooms" ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {rooms.map((room) => (
              <div
                key={room.id}
                className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"
              >
                <div className="border-b border-slate-100 bg-slate-50 px-4 py-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <BedDouble className="h-4 w-4 text-slate-400" />
                      <span className="font-semibold text-slate-900">Room {room.roomNumber}</span>
                    </div>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-8 w-8">
                          <MoreVertical className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => handleEditRoom(room)}>
                          <Edit2 className="mr-2 h-4 w-4" />
                          Edit Room
                        </DropdownMenuItem>
                        {room.status !== "AVAILABLE" && (
                          <DropdownMenuItem onClick={() => handleStatusChange(room.id, "AVAILABLE")}>
                            <CheckCircle className="mr-2 h-4 w-4" />
                            Mark Available
                          </DropdownMenuItem>
                        )}
                        {room.status !== "MAINTENANCE" && (
                          <DropdownMenuItem onClick={() => handleStatusChange(room.id, "MAINTENANCE")}>
                            <Wrench className="mr-2 h-4 w-4" />
                            Set Maintenance
                          </DropdownMenuItem>
                        )}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </div>
                <div className="p-4">
                  <div className="mb-3 flex items-center justify-between">
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${statusColors[room.status]}`}
                    >
                      {room.status}
                    </span>
                    <span className="text-sm text-slate-500">Floor {room.floor}</span>
                  </div>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-slate-500">Capacity</span>
                      <span className="font-medium">{room.capacity} person(s)</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Rate</span>
                      <span className="font-medium text-emerald-600">
                        {CURRENCY_SYMBOL}{room.rate}/night
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Branch</span>
                      <span className="font-medium">{room.branch.name}</span>
                    </div>
                  </div>
                  {room.amenities.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-1">
                      {room.amenities.slice(0, 3).map((amenity) => (
                        <span
                          key={amenity}
                          className="rounded bg-slate-100 px-2 py-0.5 text-xs text-slate-600"
                        >
                          {amenity}
                        </span>
                      ))}
                      {room.amenities.length > 3 && (
                        <span className="rounded bg-slate-100 px-2 py-0.5 text-xs text-slate-600">
                          +{room.amenities.length - 3}
                        </span>
                      )}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50">
                    <th className="px-4 py-3 text-left text-xs font-medium uppercase text-slate-500">
                      Guest
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium uppercase text-slate-500">
                      Room
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium uppercase text-slate-500">
                      Check-in
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium uppercase text-slate-500">
                      Expected Out
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium uppercase text-slate-500">
                      Amount
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium uppercase text-slate-500">
                      Status
                    </th>
                    <th className="px-4 py-3"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {lodgings.filter((l) => l.status === "ACTIVE").map((lodging) => (
                    <tr key={lodging.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3">
                        <div>
                          <p className="font-medium text-slate-900">{lodging.guestName}</p>
                          <p className="text-sm text-slate-500">{lodging.guestPhone}</p>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span className="font-medium">Room {lodging.room.roomNumber}</span>
                      </td>
                      <td className="px-4 py-3 text-sm text-slate-600">
                        {new Date(lodging.checkIn).toLocaleDateString()}
                      </td>
                      <td className="px-4 py-3 text-sm text-slate-600">
                        {new Date(lodging.expectedCheckOut).toLocaleDateString()}
                      </td>
                      <td className="px-4 py-3">
                        <span className="font-medium text-emerald-600">
                          {CURRENCY_SYMBOL}{lodging.totalCharge}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span className="rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-medium text-blue-700">
                          {lodging.status}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleOpenCheckout(lodging)}
                          disabled={loading}
                        >
                          Check Out
                        </Button>
                      </td>
                    </tr>
                  ))}
                  {lodgings.filter((l) => l.status === "ACTIVE").length === 0 && (
                    <tr>
                      <td colSpan={7} className="px-4 py-12 text-center text-slate-500">
                        No active guests at the moment
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Room Modal */}
      <Dialog open={roomModalOpen} onOpenChange={setRoomModalOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>{editRoom ? "Edit Room" : "Add New Room"}</DialogTitle>
            <DialogDescription>
              {editRoom ? "Update room details" : "Create a new room for lodging"}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmitRoom} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="branchId">Branch</Label>
                <Select name="branchId" defaultValue={editRoom?.branch.id || branches[0]?.id}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select branch" />
                  </SelectTrigger>
                  <SelectContent>
                    {branches.map((branch) => (
                      <SelectItem key={branch.id} value={branch.id}>
                        {branch.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="roomNumber">Room Number</Label>
                <Input
                  id="roomNumber"
                  name="roomNumber"
                  placeholder="e.g., 101"
                  defaultValue={editRoom?.roomNumber || ""}
                  required
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-2">
                <Label htmlFor="floor">Floor</Label>
                <Input
                  id="floor"
                  name="floor"
                  type="number"
                  min="1"
                  defaultValue={editRoom?.floor || 1}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="capacity">Capacity</Label>
                <Input
                  id="capacity"
                  name="capacity"
                  type="number"
                  min="1"
                  defaultValue={editRoom?.capacity || 1}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="rate">Rate ({CURRENCY_SYMBOL})</Label>
                <Input
                  id="rate"
                  name="rate"
                  type="number"
                  min="0"
                  step="0.01"
                  defaultValue={editRoom?.rate || 50}
                  required
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="amenities">Amenities (comma-separated)</Label>
              <Input
                id="amenities"
                name="amenities"
                placeholder="e.g., AC, TV, WiFi"
                defaultValue={editRoom?.amenities.join(", ") || ""}
              />
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setRoomModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={loading}>
                {loading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Saving...
                  </>
                ) : editRoom ? (
                  "Update Room"
                ) : (
                  "Add Room"
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Checkout Dialog */}
      {selectedLodging && (
        <LodgingCheckoutDialog
          open={checkoutDialogOpen}
          onOpenChange={setCheckoutDialogOpen}
          lodging={selectedLodging}
          enabledPaymentMethods={enabledPaymentMethods}
        />
      )}
    </>
  );
}
