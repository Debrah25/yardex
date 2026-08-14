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
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Users,
  Plus,
  MoreVertical,
  Edit2,
  Ban,
  CheckCircle,
  Loader2,
  Search,
  Phone,
  Mail,
  Building,
  Award,
  AlertTriangle,
  Star,
} from "lucide-react";
import { createDriver, updateDriver, toggleBlacklist } from "@/lib/actions/drivers";

interface Driver {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  licenseNumber: string | null;
  company: string | null;
  isBlacklisted: boolean;
  blacklistReason: string | null;
  loyaltyPoints: number;
  totalVisits: number;
  branch: { id: string; name: string };
  _count: { bookings: number; truckEntries: number };
}

interface Branch {
  id: string;
  name: string;
}

interface DriverStats {
  total: number;
  blacklisted: number;
  topDrivers: Array<{
    id: string;
    name: string;
    phone: string;
    totalVisits: number;
    loyaltyPoints: number;
  }>;
}

interface DriversPageProps {
  drivers: Driver[];
  branches: Branch[];
  stats: DriverStats;
  pagination: {
    page: number;
    totalPages: number;
    total: number;
    hasMore: boolean;
  };
}

export function DriversPage({ drivers, branches, stats, pagination }: DriversPageProps) {
  const router = useRouter();
  const [modalOpen, setModalOpen] = React.useState(false);
  const [blacklistModalOpen, setBlacklistModalOpen] = React.useState(false);
  const [editDriver, setEditDriver] = React.useState<Driver | null>(null);
  const [selectedDriver, setSelectedDriver] = React.useState<Driver | null>(null);
  const [loading, setLoading] = React.useState(false);
  const [searchQuery, setSearchQuery] = React.useState("");

  const handleAdd = () => {
    setEditDriver(null);
    setModalOpen(true);
  };

  const handleEdit = (driver: Driver) => {
    setEditDriver(driver);
    setModalOpen(true);
  };

  const handleBlacklistClick = (driver: Driver) => {
    setSelectedDriver(driver);
    setBlacklistModalOpen(true);
  };

  const handleSearch = () => {
    const params = new URLSearchParams(window.location.search);
    if (searchQuery) {
      params.set("search", searchQuery);
    } else {
      params.delete("search");
    }
    router.push(`/dashboard/drivers?${params.toString()}`);
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);

    const formData = new FormData(e.currentTarget);
    const data = {
      branchId: formData.get("branchId") as string,
      name: formData.get("name") as string,
      phone: formData.get("phone") as string,
      email: (formData.get("email") as string) || undefined,
      licenseNumber: (formData.get("licenseNumber") as string) || undefined,
      company: (formData.get("company") as string) || undefined,
    };

    if (editDriver) {
      await updateDriver(editDriver.id, data);
    } else {
      await createDriver(data);
    }

    setModalOpen(false);
    router.refresh();
    setLoading(false);
  };

  const handleBlacklist = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!selectedDriver) return;

    setLoading(true);
    const formData = new FormData(e.currentTarget);
    const reason = formData.get("reason") as string;
    
    await toggleBlacklist(selectedDriver.id, reason || undefined);
    
    setBlacklistModalOpen(false);
    router.refresh();
    setLoading(false);
  };

  return (
    <>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Drivers</h1>
            <p className="text-slate-500">Manage driver records and loyalty</p>
          </div>
          <Button onClick={handleAdd} className="gap-2">
            <Plus className="h-4 w-4" />
            Add Driver
          </Button>
        </div>

        {/* Stats */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-100">
                <Users className="h-5 w-5 text-blue-600" />
              </div>
              <div>
                <p className="text-sm text-slate-500">Total Drivers</p>
                <p className="text-2xl font-bold text-slate-900">{stats.total}</p>
              </div>
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-red-100">
                <Ban className="h-5 w-5 text-red-600" />
              </div>
              <div>
                <p className="text-sm text-slate-500">Blacklisted</p>
                <p className="text-2xl font-bold text-red-600">{stats.blacklisted}</p>
              </div>
            </div>
          </div>
          <div className="col-span-2 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex items-center gap-2 text-sm font-medium text-slate-900">
              <Star className="h-4 w-4 text-amber-500" />
              Top Visitors
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {stats.topDrivers.slice(0, 5).map((driver, index) => (
                <div
                  key={driver.id}
                  className="flex items-center gap-2 rounded-full bg-slate-100 px-3 py-1"
                >
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-amber-500 text-xs font-bold text-white">
                    {index + 1}
                  </span>
                  <span className="text-sm font-medium">{driver.name}</span>
                  <span className="text-xs text-slate-500">({driver.totalVisits} visits)</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Search */}
        <div className="flex items-center gap-2">
          <div className="relative flex-1 sm:max-w-sm">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input
              placeholder="Search by name, phone, or company..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSearch()}
              className="pl-9"
            />
          </div>
          <Button onClick={handleSearch} variant="outline">
            Search
          </Button>
        </div>

        {/* Drivers Table */}
        <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50">
                  <th className="px-4 py-3 text-left text-xs font-medium uppercase text-slate-500">
                    Driver
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium uppercase text-slate-500">
                    Contact
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium uppercase text-slate-500">
                    Company
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium uppercase text-slate-500">
                    Activity
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium uppercase text-slate-500">
                    Status
                  </th>
                  <th className="px-4 py-3"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {drivers.map((driver) => (
                  <tr key={driver.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 font-semibold text-slate-600">
                          {driver.name.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <p className="font-medium text-slate-900">{driver.name}</p>
                          <p className="text-xs text-slate-500">{driver.branch.name}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="space-y-1">
                        <div className="flex items-center gap-1 text-sm">
                          <Phone className="h-3.5 w-3.5 text-slate-400" />
                          {driver.phone}
                        </div>
                        {driver.email && (
                          <div className="flex items-center gap-1 text-sm text-slate-500">
                            <Mail className="h-3.5 w-3.5 text-slate-400" />
                            {driver.email}
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      {driver.company ? (
                        <div className="flex items-center gap-1 text-sm">
                          <Building className="h-3.5 w-3.5 text-slate-400" />
                          {driver.company}
                        </div>
                      ) : (
                        <span className="text-sm text-slate-400">-</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-4">
                        <div className="text-center">
                          <p className="text-lg font-bold text-slate-900">{driver.totalVisits}</p>
                          <p className="text-xs text-slate-500">Visits</p>
                        </div>
                        <div className="text-center">
                          <div className="flex items-center gap-1">
                            <Award className="h-4 w-4 text-amber-500" />
                            <p className="text-lg font-bold text-amber-600">{driver.loyaltyPoints}</p>
                          </div>
                          <p className="text-xs text-slate-500">Points</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      {driver.isBlacklisted ? (
                        <div className="flex items-center gap-1">
                          <span className="rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-medium text-red-700">
                            Blacklisted
                          </span>
                        </div>
                      ) : (
                        <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-medium text-emerald-700">
                          Active
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-8 w-8">
                            <MoreVertical className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => handleEdit(driver)}>
                            <Edit2 className="mr-2 h-4 w-4" />
                            Edit
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            onClick={() => handleBlacklistClick(driver)}
                            className={driver.isBlacklisted ? "text-emerald-600" : "text-red-600"}
                          >
                            {driver.isBlacklisted ? (
                              <>
                                <CheckCircle className="mr-2 h-4 w-4" />
                                Remove from Blacklist
                              </>
                            ) : (
                              <>
                                <Ban className="mr-2 h-4 w-4" />
                                Blacklist Driver
                              </>
                            )}
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </td>
                  </tr>
                ))}
                {drivers.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-4 py-12 text-center text-slate-500">
                      No drivers found
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {pagination.totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-slate-100 px-4 py-3">
              <p className="text-sm text-slate-500">
                Page {pagination.page} of {pagination.totalPages} ({pagination.total} total)
              </p>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={pagination.page <= 1}
                  onClick={() => {
                    const params = new URLSearchParams(window.location.search);
                    params.set("page", String(pagination.page - 1));
                    router.push(`/dashboard/drivers?${params.toString()}`);
                  }}
                >
                  Previous
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={!pagination.hasMore}
                  onClick={() => {
                    const params = new URLSearchParams(window.location.search);
                    params.set("page", String(pagination.page + 1));
                    router.push(`/dashboard/drivers?${params.toString()}`);
                  }}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Add/Edit Modal */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>{editDriver ? "Edit Driver" : "Add New Driver"}</DialogTitle>
            <DialogDescription>
              {editDriver ? "Update driver information" : "Register a new driver"}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="name">Full Name *</Label>
                <Input
                  id="name"
                  name="name"
                  placeholder="John Doe"
                  defaultValue={editDriver?.name || ""}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="phone">Phone Number *</Label>
                <Input
                  id="phone"
                  name="phone"
                  type="tel"
                  placeholder="+233 24 123 4567"
                  defaultValue={editDriver?.phone || ""}
                  required
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  name="email"
                  type="email"
                  placeholder="john@example.com"
                  defaultValue={editDriver?.email || ""}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="licenseNumber">License Number</Label>
                <Input
                  id="licenseNumber"
                  name="licenseNumber"
                  placeholder="DL-12345"
                  defaultValue={editDriver?.licenseNumber || ""}
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="company">Company</Label>
                <Input
                  id="company"
                  name="company"
                  placeholder="Transport Co."
                  defaultValue={editDriver?.company || ""}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="branchId">Branch *</Label>
                <Select name="branchId" defaultValue={editDriver?.branch.id || branches[0]?.id}>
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
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={loading}>
                {loading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Saving...
                  </>
                ) : editDriver ? (
                  "Update Driver"
                ) : (
                  "Add Driver"
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Blacklist Modal */}
      <Dialog open={blacklistModalOpen} onOpenChange={setBlacklistModalOpen}>
        <DialogContent className="sm:max-w-[400px]">
          <DialogHeader>
            <div className="flex items-center gap-3">
              <div className={`flex h-10 w-10 items-center justify-center rounded-full ${
                selectedDriver?.isBlacklisted ? "bg-emerald-100" : "bg-red-100"
              }`}>
                {selectedDriver?.isBlacklisted ? (
                  <CheckCircle className="h-5 w-5 text-emerald-600" />
                ) : (
                  <AlertTriangle className="h-5 w-5 text-red-600" />
                )}
              </div>
              <div>
                <DialogTitle>
                  {selectedDriver?.isBlacklisted ? "Remove from Blacklist" : "Blacklist Driver"}
                </DialogTitle>
                <DialogDescription>
                  {selectedDriver?.name}
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          <form onSubmit={handleBlacklist} className="space-y-4">
            {!selectedDriver?.isBlacklisted && (
              <div className="space-y-2">
                <Label htmlFor="reason">Reason for blacklisting</Label>
                <Input
                  id="reason"
                  name="reason"
                  placeholder="e.g., Repeated violations, Non-payment"
                />
              </div>
            )}

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setBlacklistModalOpen(false)}>
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={loading}
                variant={selectedDriver?.isBlacklisted ? "default" : "destructive"}
              >
                {loading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : selectedDriver?.isBlacklisted ? (
                  "Remove from Blacklist"
                ) : (
                  "Blacklist Driver"
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
