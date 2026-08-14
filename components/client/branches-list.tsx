"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import { BranchModal } from "./branch-modal";
import { 
  Plus, 
  Building2, 
  MapPin, 
  Truck, 
  BedDouble, 
  TrendingUp,
  AlertTriangle,
  Edit2,
  MoreVertical
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { CURRENCY_SYMBOL } from "@/lib/constants";

interface BranchStats {
  activeTrucks: number;
  availableParking: number;
  occupiedRooms: number;
  availableRooms: number;
  todayRevenue: number;
  unpaidBalance: number;
  overstayedTrucks: number;
}

interface Branch {
  id: string;
  name: string;
  location: string;
  parkingCapacity: number;
  lodgingCapacity: number;
  stats: BranchStats;
}

interface BranchesListProps {
  branches: Branch[];
}

export function BranchesList({ branches }: BranchesListProps) {
  const [modalOpen, setModalOpen] = React.useState(false);
  const [editBranch, setEditBranch] = React.useState<Branch | null>(null);

  const handleEdit = (branch: Branch) => {
    setEditBranch({
      ...branch,
      parkingRate: 20,
      lodgingRate: 50,
    } as Branch & { parkingRate: number; lodgingRate: number });
    setModalOpen(true);
  };

  const handleAdd = () => {
    setEditBranch(null);
    setModalOpen(true);
  };

  return (
    <>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Branches</h1>
            <p className="text-slate-500">Manage your truck yard locations</p>
          </div>
          <Button onClick={handleAdd} className="gap-2">
            <Plus className="h-4 w-4" />
            Add Branch
          </Button>
        </div>

        {/* Branch Cards Grid */}
        {branches.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-200 bg-slate-50 py-16">
            <Building2 className="h-12 w-12 text-slate-300" />
            <h3 className="mt-4 text-lg font-medium text-slate-900">No branches yet</h3>
            <p className="mt-1 text-sm text-slate-500">Get started by creating your first branch.</p>
            <Button onClick={handleAdd} className="mt-4 gap-2">
              <Plus className="h-4 w-4" />
              Add Branch
            </Button>
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
            {branches.map((branch) => (
              <div
                key={branch.id}
                className="group relative overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm transition-all hover:shadow-md"
              >
                {/* Header */}
                <div className="bg-linear-to-r from-blue-600 to-blue-700 p-4 text-white">
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="text-lg font-semibold">{branch.name}</h3>
                      <div className="mt-1 flex items-center gap-1 text-blue-100">
                        <MapPin className="h-3.5 w-3.5" />
                        <span className="text-sm">{branch.location}</span>
                      </div>
                    </div>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-white/80 hover:bg-white/10 hover:text-white"
                        >
                          <MoreVertical className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => handleEdit(branch)}>
                          <Edit2 className="mr-2 h-4 w-4" />
                          Edit Branch
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </div>

                {/* Stats Grid */}
                <div className="p-4">
                  <div className="grid grid-cols-2 gap-4">
                    {/* Parking */}
                    <div className="rounded-lg bg-slate-50 p-3">
                      <div className="flex items-center gap-2 text-slate-600">
                        <Truck className="h-4 w-4" />
                        <span className="text-xs font-medium uppercase">Parking</span>
                      </div>
                      <div className="mt-2">
                        <span className="text-2xl font-bold text-slate-900">
                          {branch.stats.activeTrucks}
                        </span>
                        <span className="text-sm text-slate-500">
                          /{branch.parkingCapacity}
                        </span>
                      </div>
                      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-slate-200">
                        <div
                          className="h-full rounded-full bg-blue-500 transition-all"
                          style={{
                            width: `${Math.min((branch.stats.activeTrucks / branch.parkingCapacity) * 100, 100)}%`,
                          }}
                        />
                      </div>
                    </div>

                    {/* Lodging */}
                    <div className="rounded-lg bg-slate-50 p-3">
                      <div className="flex items-center gap-2 text-slate-600">
                        <BedDouble className="h-4 w-4" />
                        <span className="text-xs font-medium uppercase">Lodging</span>
                      </div>
                      <div className="mt-2">
                        <span className="text-2xl font-bold text-slate-900">
                          {branch.stats.occupiedRooms}
                        </span>
                        <span className="text-sm text-slate-500">
                          /{branch.lodgingCapacity}
                        </span>
                      </div>
                      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-slate-200">
                        <div
                          className="h-full rounded-full bg-emerald-500 transition-all"
                          style={{
                            width: `${Math.min((branch.stats.occupiedRooms / branch.lodgingCapacity) * 100, 100)}%`,
                          }}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Revenue & Alerts */}
                  <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4">
                    <div>
                      <div className="flex items-center gap-1 text-slate-500">
                        <TrendingUp className="h-3.5 w-3.5" />
                        <span className="text-xs">Today&apos;s Revenue</span>
                      </div>
                      <p className="mt-0.5 text-lg font-semibold text-emerald-600">
                        {CURRENCY_SYMBOL}{branch.stats.todayRevenue.toLocaleString()}
                      </p>
                    </div>
                    {branch.stats.overstayedTrucks > 0 && (
                      <div className="flex items-center gap-1.5 rounded-full bg-red-50 px-3 py-1.5 text-red-600">
                        <AlertTriangle className="h-3.5 w-3.5" />
                        <span className="text-xs font-medium">
                          {branch.stats.overstayedTrucks} overstayed
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <BranchModal
        open={modalOpen}
        onOpenChange={setModalOpen}
        branch={editBranch as any}
      />
    </>
  );
}
