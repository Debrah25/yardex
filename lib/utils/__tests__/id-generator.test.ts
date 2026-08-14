import { describe, expect, it } from "vitest";
import {
  generateShortBookingReference,
  generateShortPaymentReference,
  generateShortTicketId,
} from "@/lib/utils/id-generator";

describe("id-generator", () => {
  it("generates ticket id with date prefix and 4 chars", () => {
    const id = generateShortTicketId();
    expect(id).toMatch(/^\d{6}[A-Z2-9]{4}$/);
  });

  it("generates booking reference with BK prefix", () => {
    const ref = generateShortBookingReference();
    expect(ref).toMatch(/^BK[A-Z2-9]{6}$/);
  });

  it("generates payment reference with PAY prefix", () => {
    const ref = generateShortPaymentReference();
    expect(ref).toMatch(/^PAY[A-Z2-9]{6}$/);
  });
});
