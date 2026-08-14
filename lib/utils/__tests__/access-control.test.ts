import { describe, expect, it } from "vitest";
import {
  canAccessBranch,
  computeParkingCharge,
  getBranchFilter,
  hasPermission,
} from "@/lib/utils/access-control";

describe("access-control", () => {
  it("grants super admin all branch permissions", () => {
    expect(hasPermission("SUPER_ADMIN", "canManageBranches")).toBe(true);
    expect(hasPermission("GATE_OFFICER", "canManageBranches")).toBe(false);
  });

  it("allows super admin to access any branch", () => {
    expect(
      canAccessBranch({ role: "SUPER_ADMIN", branchId: null }, "branch-accra")
    ).toBe(true);
  });

  it("restricts gate officer to assigned branch", () => {
    expect(
      canAccessBranch({ role: "GATE_OFFICER", branchId: "branch-accra" }, "branch-accra")
    ).toBe(true);
    expect(
      canAccessBranch({ role: "GATE_OFFICER", branchId: "branch-accra" }, "branch-kumasi")
    ).toBe(false);
  });

  it("returns empty branch filter for super admin", () => {
    expect(getBranchFilter({ role: "SUPER_ADMIN", branchId: null })).toEqual({});
  });

  it("returns branch filter for branch staff", () => {
    expect(getBranchFilter({ role: "GATE_OFFICER", branchId: "branch-accra" })).toEqual({
      branchId: "branch-accra",
    });
  });
});

describe("computeParkingCharge", () => {
  it("calculates hourly parking charge", () => {
    expect(computeParkingCharge(25, "PER_HOUR", 4)).toBe(100);
  });

  it("calculates daily parking charge with partial day rounded up", () => {
    expect(computeParkingCharge(200, "PER_DAY", 25)).toBe(400);
  });
});
