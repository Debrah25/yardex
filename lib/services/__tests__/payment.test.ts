import { describe, expect, it } from "vitest";
import { detectNetwork } from "@/lib/services/payment";

describe("detectNetwork", () => {
  it("detects MTN numbers", () => {
    expect(detectNetwork("0241234567")).toBe("MTN");
    expect(detectNetwork("233241234567")).toBe("MTN");
  });

  it("detects Vodafone numbers", () => {
    expect(detectNetwork("0201234567")).toBe("VODAFONE");
  });

  it("detects AirtelTigo numbers", () => {
    expect(detectNetwork("0261234567")).toBe("AIRTELTIGO");
  });

  it("returns null for unknown prefix", () => {
    expect(detectNetwork("0191234567")).toBeNull();
  });
});
