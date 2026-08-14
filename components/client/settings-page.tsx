"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Building2,
  Bell,
  Shield,
  Coins,
  Clock,
  Save,
  Loader2,
  Check,
  AlertCircle,
  Globe,
  MessageCircle,
  QrCode,
  RefreshCw,
  CheckCircle2,
  XCircle,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { updateBranch } from "@/lib/actions/branches";
import { CURRENCY_SYMBOL } from "@/lib/constants";

interface Branch {
  id: string;
  name: string;
  location: string;
  address: string | null;
  phone: string | null;
  email: string | null;
  parkingCapacity: number;
  lodgingCapacity: number;
  parkingRate: number;
  parkingRateType: "PER_HOUR" | "PER_DAY";
  lodgingRate: number;
  overstayMultiplier: number;
  notificationChannel: "WHATSAPP" | "SMS" | "EMAIL";
}

interface SettingsPageProps {
  branch: Branch | null;
  branches?: Branch[];
  userRole: string;
}

export function SettingsPage({ branch, branches = [], userRole }: SettingsPageProps) {
  const [selectedBranch, setSelectedBranch] = React.useState<Branch | null>(branch);
  const router = useRouter();
  const [loading, setLoading] = React.useState(false);
  const [, setSaved] = React.useState(false);
  const [, setError] = React.useState<string | null>(null);
  const [activeTab, setActiveTab] = React.useState("general");

  const _handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!branch) return;

    setLoading(true);
    setError(null);
    setSaved(false);

    const formData = new FormData(e.currentTarget);
    const data = {
      name: formData.get("name") as string,
      location: formData.get("location") as string,
      address: formData.get("address") as string || undefined,
      phone: formData.get("phone") as string || undefined,
      email: formData.get("email") as string || undefined,
      parkingCapacity: parseInt(formData.get("parkingCapacity") as string),
      lodgingCapacity: parseInt(formData.get("lodgingCapacity") as string),
      parkingRate: parseFloat(formData.get("parkingRate") as string),
      parkingRateType: formData.get("parkingRateType") as "PER_HOUR" | "PER_DAY",
      lodgingRate: parseFloat(formData.get("lodgingRate") as string),
    };

    const result = await updateBranch(branch.id, data);

    if (result.success) {
      toast.success("Settings saved successfully");
      router.refresh();
    } else {
      toast.error(result.error || "Failed to save settings");
    }

    setLoading(false);
  };

  const tabs = [
    { id: "general", label: "General", icon: Building2 },
    { id: "pricing", label: "Pricing", icon: Coins },
    { id: "whatsapp", label: "WhatsApp", icon: MessageCircle },
    { id: "notifications", label: "Notifications", icon: Bell },
    { id: "security", label: "Security", icon: Shield },
  ];

  // For SUPER_ADMIN without a branch, use selected branch or allow selection
  const activeBranch = selectedBranch || branch;

  if (!branch && userRole !== "SUPER_ADMIN") {
    return (
      <div className="flex flex-col items-center justify-center py-12">
        <AlertCircle className="h-12 w-12 text-slate-300" />
        <h2 className="mt-4 text-lg font-medium text-slate-900">No Branch Assigned</h2>
        <p className="mt-1 text-slate-500">Contact your administrator to assign you to a branch.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Settings</h1>
        <p className="text-slate-500">Manage your branch and system preferences</p>
      </div>

      <div className="flex flex-col gap-6 lg:flex-row">
        {/* Sidebar */}
        <div className="w-full lg:w-64 shrink-0">
          <div className="rounded-xl border border-slate-200 bg-white p-2 shadow-sm">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm font-medium transition-colors ${
                    activeTab === tab.id
                      ? "bg-blue-50 text-blue-700"
                      : "text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Content */}
        <div className="flex-1">
          <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
            {activeTab === "general" && !activeBranch && userRole === "SUPER_ADMIN" && branches.length > 0 && (
              <div className="p-6">
                <div className="mb-6 rounded-xl bg-linear-to-r from-blue-50 to-indigo-50 p-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-600">
                      <Globe className="h-5 w-5 text-white" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-blue-900">Select a Branch</h3>
                      <p className="text-sm text-blue-700">As a Super Admin, choose a branch to configure</p>
                    </div>
                  </div>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  {branches.map((b) => (
                    <button
                      key={b.id}
                      onClick={() => setSelectedBranch(b)}
                      className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 text-left transition-all hover:border-blue-300 hover:shadow-md"
                    >
                      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100">
                        <Building2 className="h-5 w-5 text-slate-600" />
                      </div>
                      <div>
                        <p className="font-medium text-slate-900">{b.name}</p>
                        <p className="text-sm text-slate-500">{b.location}</p>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {activeTab === "general" && activeBranch && (
              <form onSubmit={async (e) => {
                e.preventDefault();
                if (!activeBranch) return;
                setLoading(true);
                const formData = new FormData(e.currentTarget);
                const data = {
                  name: formData.get("name") as string,
                  location: formData.get("location") as string,
                  address: formData.get("address") as string || undefined,
                  phone: formData.get("phone") as string || undefined,
                  email: formData.get("email") as string || undefined,
                  parkingCapacity: parseInt(formData.get("parkingCapacity") as string),
                  lodgingCapacity: parseInt(formData.get("lodgingCapacity") as string),
                  parkingRate: parseFloat(formData.get("parkingRate") as string) || activeBranch.parkingRate,
                  parkingRateType: (formData.get("parkingRateType") as "PER_HOUR" | "PER_DAY") || activeBranch.parkingRateType,
                  lodgingRate: parseFloat(formData.get("lodgingRate") as string) || activeBranch.lodgingRate,
                };
                const result = await updateBranch(activeBranch.id, data);
                if (result.success) {
                  toast.success("Settings saved successfully");
                  router.refresh();
                } else {
                  toast.error(result.error || "Failed to save settings");
                }
                setLoading(false);
              }}>
                <div className="border-b border-slate-100 bg-linear-to-r from-slate-50 to-slate-100 p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="text-lg font-semibold text-slate-900">Branch Information</h2>
                      <p className="text-sm text-slate-500">Update your branch details</p>
                    </div>
                    {userRole === "SUPER_ADMIN" && branches.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setSelectedBranch(null)}
                        className="text-sm text-blue-600 hover:text-blue-700"
                      >
                        Switch Branch
                      </button>
                    )}
                  </div>
                </div>

                <div className="space-y-6 p-6">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="name">Branch Name</Label>
                      <Input
                        id="name"
                        name="name"
                        defaultValue={activeBranch.name}
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="location">Location</Label>
                      <Input
                        id="location"
                        name="location"
                        defaultValue={activeBranch.location}
                        required
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="address">Full Address</Label>
                    <Input
                      id="address"
                      name="address"
                      defaultValue={activeBranch.address || ""}
                    />
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="phone">Phone</Label>
                      <Input
                        id="phone"
                        name="phone"
                        type="tel"
                        defaultValue={activeBranch.phone || ""}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="email">Email</Label>
                      <Input
                        id="email"
                        name="email"
                        type="email"
                        defaultValue={activeBranch.email || ""}
                      />
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="parkingCapacity">Parking Capacity</Label>
                      <Input
                        id="parkingCapacity"
                        name="parkingCapacity"
                        type="number"
                        min="1"
                        defaultValue={activeBranch.parkingCapacity}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="lodgingCapacity">Lodging Capacity</Label>
                      <Input
                        id="lodgingCapacity"
                        name="lodgingCapacity"
                        type="number"
                        min="0"
                        defaultValue={activeBranch.lodgingCapacity}
                      />
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-3 border-t border-slate-100 bg-slate-50 px-6 py-4">
                  <Button type="submit" disabled={loading}>
                    {loading ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Saving...
                      </>
                    ) : (
                      <>
                        <Save className="mr-2 h-4 w-4" />
                        Save Changes
                      </>
                    )}
                  </Button>
                </div>
              </form>
            )}

            {activeTab === "pricing" && !activeBranch && userRole === "SUPER_ADMIN" && (
              <div className="p-6 text-center">
                <Coins className="mx-auto h-12 w-12 text-slate-300" />
                <p className="mt-4 text-slate-500">Select a branch from the General tab first</p>
              </div>
            )}

            {activeTab === "pricing" && activeBranch && (
              <form key={`pricing-${activeBranch.id}-${activeBranch.parkingRateType}`} onSubmit={async (e) => {
                e.preventDefault();
                if (!activeBranch) return;
                setLoading(true);
                const formData = new FormData(e.currentTarget);
                const data = {
                  name: activeBranch.name,
                  location: activeBranch.location,
                  parkingCapacity: activeBranch.parkingCapacity,
                  lodgingCapacity: activeBranch.lodgingCapacity,
                  parkingRate: parseFloat(formData.get("parkingRate") as string),
                  parkingRateType: formData.get("parkingRateType") as "PER_HOUR" | "PER_DAY",
                  lodgingRate: parseFloat(formData.get("lodgingRate") as string),
                };
                const result = await updateBranch(activeBranch.id, data);
                if (result.success) {
                  toast.success("Pricing updated successfully");
                  router.refresh();
                } else {
                  toast.error(result.error || "Failed to update pricing");
                }
                setLoading(false);
              }}>
                <div className="border-b border-slate-100 bg-linear-to-r from-emerald-50 to-teal-50 p-6">
                  <h2 className="text-lg font-semibold text-slate-900">Pricing Settings</h2>
                  <p className="text-sm text-slate-500">Configure rates for {activeBranch.name}</p>
                </div>

                <div className="space-y-6 p-6">
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <Label>Parking Rate Type</Label>
                      <div className="flex gap-4">
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="radio"
                            name="parkingRateType"
                            value="PER_HOUR"
                            defaultChecked={activeBranch.parkingRateType === "PER_HOUR"}
                            className="h-4 w-4 text-blue-600"
                          />
                          <span className="text-sm">Per Hour</span>
                        </label>
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="radio"
                            name="parkingRateType"
                            value="PER_DAY"
                            defaultChecked={activeBranch.parkingRateType === "PER_DAY"}
                            className="h-4 w-4 text-blue-600"
                          />
                          <span className="text-sm">Per Day</span>
                        </label>
                      </div>
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="parkingRate">Parking Rate ({CURRENCY_SYMBOL})</Label>
                      <Input
                        id="parkingRate"
                        name="parkingRate"
                        type="number"
                        min="0"
                        step="0.01"
                        defaultValue={activeBranch.parkingRate}
                      />
                      <p className="text-xs text-slate-500">
                        Rate will be charged {activeBranch.parkingRateType === "PER_DAY" ? "per day" : "per hour"}
                      </p>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="lodgingRate">Lodging Rate ({CURRENCY_SYMBOL}/night)</Label>
                      <Input
                        id="lodgingRate"
                        name="lodgingRate"
                        type="number"
                        min="0"
                        step="0.01"
                        defaultValue={activeBranch.lodgingRate}
                      />
                    </div>
                  </div>

                  <div className="rounded-lg border border-slate-200 bg-linear-to-r from-slate-50 to-slate-100 p-4">
                    <div className="flex items-center gap-2 text-sm font-medium text-slate-900">
                      <Clock className="h-4 w-4" />
                      Overstay Settings
                    </div>
                    <p className="mt-1 text-sm text-slate-500">
                      Current multiplier: <strong>{activeBranch.overstayMultiplier}x</strong> for overstay charges
                    </p>
                    <p className="mt-2 text-xs text-slate-400">
                      Contact your administrator to modify overstay settings.
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-3 border-t border-slate-100 bg-slate-50 px-6 py-4">
                  <Button type="submit" disabled={loading}>
                    {loading ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Saving...
                      </>
                    ) : (
                      <>
                        <Save className="mr-2 h-4 w-4" />
                        Save Changes
                      </>
                    )}
                  </Button>
                </div>
              </form>
            )}

            {activeTab === "notifications" && activeBranch && (
              <form key={`notifications-${activeBranch.id}-${activeBranch.notificationChannel}`} onSubmit={async (e) => {
                e.preventDefault();
                if (!activeBranch) return;
                setLoading(true);
                const formData = new FormData(e.currentTarget);
                const data = {
                  notificationChannel: formData.get("notificationChannel") as "WHATSAPP" | "SMS" | "EMAIL" | "BOTH",
                };
                const result = await updateBranch(activeBranch.id, data);
                if (result.success) {
                  toast.success("Notification settings updated successfully");
                  router.refresh();
                } else {
                  toast.error(result.error || "Failed to update settings");
                }
                setLoading(false);
              }}>
                <div className="border-b border-slate-100 p-6">
                  <h2 className="text-lg font-semibold text-slate-900">Notification Settings</h2>
                  <p className="text-sm text-slate-500">Configure how you receive alerts</p>
                </div>

                <div className="space-y-6 p-6">
                  {/* Notification Channel Selector */}
                  <div className="rounded-lg border border-blue-200 bg-blue-50 p-4">
                    <h3 className="font-semibold text-blue-900 mb-3">Notification Channel</h3>
                    <p className="text-sm text-blue-700 mb-4">
                      Choose how you want to receive notifications for bookings, entries, payments, and alerts.
                    </p>
                    <div className="space-y-3">
                      <label className="flex items-start gap-3 cursor-pointer p-3 rounded-lg border border-blue-200 bg-white hover:bg-blue-50 transition-colors">
                        <input
                          type="radio"
                          name="notificationChannel"
                          value="WHATSAPP"
                          defaultChecked={activeBranch.notificationChannel === "WHATSAPP"}
                          className="mt-1 h-4 w-4 text-blue-600"
                        />
                        <div className="flex-1">
                          <div className="font-medium text-slate-900">WhatsApp Only</div>
                          <div className="text-sm text-slate-600">
                            Send all notifications via WhatsApp messages
                          </div>
                        </div>
                      </label>
                      
                      <label className="flex items-start gap-3 cursor-pointer p-3 rounded-lg border border-blue-200 bg-white hover:bg-blue-50 transition-colors">
                        <input
                          type="radio"
                          name="notificationChannel"
                          value="SMS"
                          defaultChecked={activeBranch.notificationChannel === "SMS"}
                          className="mt-1 h-4 w-4 text-blue-600"
                        />
                        <div className="flex-1">
                          <div className="font-medium text-slate-900">SMS Only</div>
                          <div className="text-sm text-slate-600">
                            Send all notifications via SMS (mNotify)
                          </div>
                        </div>
                      </label>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div className="flex items-center justify-between rounded-lg border border-slate-200 p-4">
                      <div>
                        <p className="font-medium text-slate-900">Overstay Alerts</p>
                        <p className="text-sm text-slate-500">Get notified when trucks overstay</p>
                      </div>
                      <div className="h-6 w-11 rounded-full bg-blue-600 p-0.5">
                        <div className="h-5 w-5 translate-x-5 rounded-full bg-white shadow transition-transform" />
                      </div>
                    </div>

                    <div className="flex items-center justify-between rounded-lg border border-slate-200 p-4">
                      <div>
                        <p className="font-medium text-slate-900">Payment Notifications</p>
                        <p className="text-sm text-slate-500">Receive payment confirmations</p>
                      </div>
                      <div className="h-6 w-11 rounded-full bg-blue-600 p-0.5">
                        <div className="h-5 w-5 translate-x-5 rounded-full bg-white shadow transition-transform" />
                      </div>
                    </div>

                    <div className="flex items-center justify-between rounded-lg border border-slate-200 p-4">
                      <div>
                        <p className="font-medium text-slate-900">Daily Reports</p>
                        <p className="text-sm text-slate-500">Get daily summary emails</p>
                      </div>
                      <div className="h-6 w-11 rounded-full bg-slate-200 p-0.5">
                        <div className="h-5 w-5 rounded-full bg-white shadow transition-transform" />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-3 border-t border-slate-100 bg-slate-50 px-6 py-4">
                  <Button type="submit" disabled={loading}>
                    {loading ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Saving...
                      </>
                    ) : (
                      <>
                        <Save className="mr-2 h-4 w-4" />
                        Save Changes
                      </>
                    )}
                  </Button>
                </div>
              </form>
            )}

            {activeTab === "security" && (
              <div>
                <div className="border-b border-slate-100 p-6">
                  <h2 className="text-lg font-semibold text-slate-900">Security Settings</h2>
                  <p className="text-sm text-slate-500">Manage your account security</p>
                </div>

                <div className="space-y-6 p-6">
                  <div className="rounded-lg border border-slate-200 p-4">
                    <h3 className="font-medium text-slate-900">Password</h3>
                    <p className="mt-1 text-sm text-slate-500">
                      Change your password to keep your account secure.
                    </p>
                    <Button variant="outline" size="sm" className="mt-3">
                      Change Password
                    </Button>
                  </div>

                  <div className="rounded-lg border border-slate-200 p-4">
                    <h3 className="font-medium text-slate-900">Two-Factor Authentication</h3>
                    <p className="mt-1 text-sm text-slate-500">
                      Add an extra layer of security to your account.
                    </p>
                    <Button variant="outline" size="sm" className="mt-3">
                      Enable 2FA
                    </Button>
                  </div>

                  <div className="rounded-lg border border-amber-200 bg-amber-50 p-4">
                    <h3 className="font-medium text-amber-800">Session Management</h3>
                    <p className="mt-1 text-sm text-amber-700">
                      You are currently logged in from 1 device.
                    </p>
                    <Button variant="outline" size="sm" className="mt-3 border-amber-300 text-amber-700 hover:bg-amber-100">
                      Sign Out All Devices
                    </Button>
                  </div>
                </div>
              </div>
            )}

            {activeTab === "whatsapp" && (
              <WhatsAppSettings userRole={userRole} />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// WhatsApp Settings Component
function WhatsAppSettings({ userRole }: { userRole: string }) {
  const [status, setStatus] = React.useState<"disconnected" | "connecting" | "connected">("disconnected");
  const [qrCode, setQrCode] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(false);
  const [phoneNumber, setPhoneNumber] = React.useState<string | null>(null);
  const [inputPhone, setInputPhone] = React.useState("");
  const [hasSession, setHasSession] = React.useState(false);
  const [requiresPhone, setRequiresPhone] = React.useState(false);

  const [configError, setConfigError] = React.useState<string | null>(null);
  const pollingRef = React.useRef<NodeJS.Timeout | null>(null);

  // Stop polling
  const stopPolling = () => {
    if (pollingRef.current) {
      clearInterval(pollingRef.current);
      pollingRef.current = null;
    }
  };

  // Start polling for connection status after QR is shown
  const startPolling = () => {
    stopPolling();
    pollingRef.current = setInterval(async () => {
      try {
        const res = await fetch("/api/whatsapp/status");
        const data = await res.json();
        if (data.status === "connected") {
          setStatus("connected");
          setPhoneNumber(data.phoneNumber || null);
          setQrCode(null);
          stopPolling();
          toast.success("WhatsApp connected successfully!");
        }
      } catch {
        // Ignore polling errors
      }
    }, 3000); // Poll every 3 seconds
  };

  // Cleanup on unmount
  React.useEffect(() => {
    return () => stopPolling();
  }, []);

  const fetchStatus = async () => {
    try {
      const res = await fetch("/api/whatsapp/status");
      const data = await res.json();
      setStatus(data.status || "disconnected");
      setPhoneNumber(data.phoneNumber || null);
      setHasSession(data.hasSession || false);
      setRequiresPhone(!data.hasSession);
      if (data.error) {
        setConfigError(data.error);
      } else {
        setConfigError(null);
      }
    } catch {
      setStatus("disconnected");
    }
  };

  const generateQR = async () => {
    // Validate phone number if required
    if (requiresPhone && !inputPhone.trim()) {
      toast.error("Please enter your WhatsApp phone number");
      return;
    }
    
    setLoading(true);
    setStatus("connecting");
    setConfigError(null);
    try {
      const res = await fetch("/api/whatsapp/qr", { 
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phoneNumber: inputPhone.trim() || undefined }),
      });
      const data = await res.json();
      if (data.requiresPhone) {
        setRequiresPhone(true);
        setStatus("disconnected");
        toast.error("Please enter your WhatsApp phone number");
      } else if (data.error) {
        setConfigError(data.error);
        setStatus("disconnected");
        toast.error(data.error);
      } else if (data.qrCode) {
        setQrCode(data.qrCode);
        setRequiresPhone(false);
        setHasSession(true);
        startPolling(); // Start polling for connection status
      } else if (data.status === "connected") {
        setStatus("connected");
        setPhoneNumber(data.phoneNumber);
        setRequiresPhone(false);
        setHasSession(true);
        toast.success("WhatsApp connected successfully!");
      }
    } catch {
      toast.error("Failed to generate QR code");
      setStatus("disconnected");
    } finally {
      setLoading(false);
    }
  };

  const disconnect = async () => {
    setLoading(true);
    stopPolling();
    try {
      await fetch("/api/whatsapp/disconnect", { method: "POST" });
      setStatus("disconnected");
      setQrCode(null);
      setPhoneNumber(null);
      toast.success("WhatsApp disconnected");
    } catch {
      toast.error("Failed to disconnect");
    } finally {
      setLoading(false);
    }
  };

  const deleteSessionHandler = async () => {
    if (!confirm("Are you sure you want to delete the WhatsApp session? This will remove it from WaSenderAPI.")) {
      return;
    }
    setLoading(true);
    stopPolling();
    try {
      const res = await fetch("/api/whatsapp/delete", { method: "POST" });
      const data = await res.json();
      if (data.success) {
        setStatus("disconnected");
        setQrCode(null);
        setPhoneNumber(null);
        setHasSession(false);
        setRequiresPhone(true);
        setInputPhone("");
        toast.success("WhatsApp session deleted");
      } else {
        toast.error(data.error || "Failed to delete session");
      }
    } catch {
      toast.error("Failed to delete session");
    } finally {
      setLoading(false);
    }
  };

  React.useEffect(() => {
    fetchStatus();
  }, []);

  // Only SUPER_ADMIN can manage WhatsApp
  if (userRole !== "SUPER_ADMIN") {
    return (
      <div className="p-6 text-center">
        <Shield className="mx-auto h-12 w-12 text-slate-300" />
        <h3 className="mt-4 font-medium text-slate-900">Access Restricted</h3>
        <p className="mt-1 text-sm text-slate-500">
          Only Super Admins can manage WhatsApp integration.
        </p>
      </div>
    );
  }

  return (
    <div>
      <div className="border-b border-slate-100 bg-linear-to-r from-green-50 to-emerald-50 p-6">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-green-600">
            <MessageCircle className="h-5 w-5 text-white" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-slate-900">WhatsApp Integration</h2>
            <p className="text-sm text-slate-500">Connect WhatsApp for notifications and alerts</p>
          </div>
        </div>
      </div>

      <div className="p-6 space-y-6">
        {/* Configuration Error */}
        {configError && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
            <div className="flex items-center gap-2">
              <AlertCircle className="h-5 w-5 text-amber-600" />
              <p className="font-medium text-amber-800">Configuration Required</p>
            </div>
            <p className="mt-1 text-sm text-amber-700">{configError}</p>
            <div className="mt-3 rounded-lg bg-amber-100 p-3">
              <p className="text-xs font-medium text-amber-800">Add to your .env file:</p>
              <code className="mt-1 block text-xs text-amber-900">
                WASENDER_PERSONAL_ACCESS_TOKEN=your_token_here
              </code>
              <p className="mt-2 text-xs text-amber-700">
                Get your token from wasenderapi.com/settings/tokens
              </p>
            </div>
          </div>
        )}

        {/* Connection Status */}
        <div className="rounded-xl border border-slate-200 p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              {status === "connected" ? (
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-green-100">
                  <CheckCircle2 className="h-5 w-5 text-green-600" />
                </div>
              ) : status === "connecting" ? (
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-amber-100">
                  <RefreshCw className="h-5 w-5 text-amber-600 animate-spin" />
                </div>
              ) : (
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100">
                  <XCircle className="h-5 w-5 text-slate-400" />
                </div>
              )}
              <div>
                <p className="font-medium text-slate-900">
                  {status === "connected" ? "Connected" : status === "connecting" ? "Connecting..." : "Not Connected"}
                </p>
                {phoneNumber && (
                  <p className="text-sm text-slate-500">{phoneNumber}</p>
                )}
              </div>
            </div>
            <div
              className={`h-3 w-3 rounded-full ${
                status === "connected" ? "bg-green-500" : status === "connecting" ? "bg-amber-500 animate-pulse" : "bg-slate-300"
              }`}
            />
          </div>
        </div>

        {/* QR Code Section */}
        {status !== "connected" && (
          <div className="rounded-xl border border-slate-200 p-6 text-center">
            <QrCode className="mx-auto h-12 w-12 text-slate-400" />
            <h3 className="mt-4 font-medium text-slate-900">Scan QR Code</h3>
            <p className="mt-1 text-sm text-slate-500">
              {requiresPhone 
                ? "Enter your WhatsApp phone number to create a new session."
                : "Click the button below to generate a QR code, then scan it with WhatsApp on your phone."}
            </p>

            {/* Phone Number Input */}
            {requiresPhone && !qrCode && (
              <div className="mt-4 max-w-xs mx-auto">
                <Label htmlFor="whatsapp-phone" className="text-left block text-sm font-medium text-slate-700">
                  WhatsApp Phone Number
                </Label>
                <Input
                  id="whatsapp-phone"
                  type="tel"
                  placeholder="+233XXXXXXXXX"
                  value={inputPhone}
                  onChange={(e) => setInputPhone(e.target.value)}
                  className="mt-1"
                />
                <p className="mt-1 text-xs text-slate-500 text-left">
                  Include country code (e.g., +233 for Ghana)
                </p>
              </div>
            )}

            {qrCode ? (
              <div className="mt-6 inline-block rounded-xl border border-slate-200 bg-white p-4">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img 
                  src={qrCode} 
                  alt="WhatsApp QR Code" 
                  className="h-48 w-48 mx-auto"
                />
                <p className="mt-3 text-xs text-slate-500">
                  Open WhatsApp → Settings → Linked Devices → Link a Device
                </p>
              </div>
            ) : (
              <Button
                onClick={generateQR}
                disabled={loading}
                className="mt-6 bg-green-600 hover:bg-green-700"
              >
                {loading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Generating...
                  </>
                ) : (
                  <>
                    <QrCode className="mr-2 h-4 w-4" />
                    Generate QR Code
                  </>
                )}
              </Button>
            )}

            {qrCode && (
              <div className="mt-4">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={generateQR}
                  disabled={loading}
                >
                  <RefreshCw className="mr-2 h-4 w-4" />
                  Refresh QR
                </Button>
              </div>
            )}
          </div>
        )}

        {/* Connected Actions */}
        {status === "connected" && (
          <div className="space-y-4">
            <div className="rounded-xl border border-green-200 bg-green-50 p-4">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-5 w-5 text-green-600" />
                <p className="font-medium text-green-800">WhatsApp is connected and ready</p>
              </div>
              <p className="mt-1 text-sm text-green-700">
                Notifications will be sent via WhatsApp to drivers and administrators.
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 p-4">
              <h4 className="font-medium text-slate-900">Notification Types</h4>
              <ul className="mt-2 space-y-2 text-sm text-slate-600">
                <li className="flex items-center gap-2">
                  <Check className="h-4 w-4 text-green-600" />
                  Entry confirmations to drivers
                </li>
                <li className="flex items-center gap-2">
                  <Check className="h-4 w-4 text-green-600" />
                  Overstay alerts
                </li>
                <li className="flex items-center gap-2">
                  <Check className="h-4 w-4 text-green-600" />
                  Payment receipts
                </li>
                <li className="flex items-center gap-2">
                  <Check className="h-4 w-4 text-green-600" />
                  Booking confirmations
                </li>
              </ul>
            </div>

            <div className="flex gap-3">
              <Button
                variant="outline"
                onClick={disconnect}
                disabled={loading}
                className="border-red-200 text-red-600 hover:bg-red-50"
              >
                {loading ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <XCircle className="mr-2 h-4 w-4" />
                )}
                Disconnect WhatsApp
              </Button>
              <Button
                variant="outline"
                onClick={deleteSessionHandler}
                disabled={loading}
                className="border-red-200 text-red-600 hover:bg-red-50"
              >
                {loading ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Trash2 className="mr-2 h-4 w-4" />
                )}
                Delete Session
              </Button>
            </div>
          </div>
        )}

        {/* Delete Session (when not connected) */}
        {status !== "connected" && (
          <div className="rounded-xl border border-slate-200 p-4">
            <h4 className="font-medium text-slate-900">Session Management</h4>
            <p className="mt-1 text-sm text-slate-500">
              If you&apos;re having issues connecting, you can delete the existing session and create a new one.
            </p>
            <Button
              variant="outline"
              onClick={deleteSessionHandler}
              disabled={loading}
              className="mt-3 border-red-200 text-red-600 hover:bg-red-50"
              size="sm"
            >
              {loading ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Trash2 className="mr-2 h-4 w-4" />
              )}
              Delete & Reset Session
            </Button>
          </div>
        )}

        {/* Info Box */}
        <div className="rounded-xl border border-blue-200 bg-blue-50 p-4">
          <h4 className="font-medium text-blue-800">How it works</h4>
          <ol className="mt-2 space-y-1 text-sm text-blue-700 list-decimal list-inside">
            <li>Click &quot;Generate QR Code&quot; button</li>
            <li>Open WhatsApp on your phone</li>
            <li>Go to Settings → Linked Devices</li>
            <li>Tap &quot;Link a Device&quot; and scan the QR code</li>
            <li>WhatsApp will automatically connect</li>
          </ol>
        </div>
      </div>
    </div>
  );
}
