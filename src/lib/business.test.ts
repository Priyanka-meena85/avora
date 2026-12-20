import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  advanceRequired,
  bookingPrice,
  canTransition,
  computeQuote,
  daysUntil,
  formatNumber,
  invoiceBreakdown,
  maxRefundable,
  paymentSummary,
  refundPercentByPolicy,
} from "./business";
import { verifyPaymentSignature, verifyWebhookSignature } from "./razorpay";

describe("numbering", () => {
  it("pads sequence numbers", () => {
    expect(formatNumber("TRV", 2026, 1)).toBe("TRV-2026-0001");
    expect(formatNumber("INV", 2026, 12345)).toBe("INV-2026-12345");
  });
});

describe("quotes and pricing", () => {
  it("computes totals with discount and tax", () => {
    const r = computeQuote([{ description: "Tour", qty: 2, unitPriceInr: 50000 }, { description: "Visa", qty: 1, unitPriceInr: 5000 }], 5000, 5);
    expect(r).toEqual({ subtotal: 105000, taxable: 100000, tax: 5000, total: 105000 });
  });
  it("rejects a discount larger than the subtotal", () => {
    expect(() => computeQuote([{ description: "x", qty: 1, unitPriceInr: 100 }], 200, 0)).toThrow();
  });
  it("prices children at half", () => {
    expect(bookingPrice(100000, 2, 1)).toBe(250000);
  });
  it("rounds the advance up", () => {
    expect(advanceRequired(100001)).toBe(25001);
  });
});

describe("payments", () => {
  it("derives payment state net of refunds", () => {
    expect(paymentSummary(1000, 0, 0).state).toBe("unpaid");
    expect(paymentSummary(1000, 400, 0)).toEqual({ net: 400, due: 600, state: "partial" });
    expect(paymentSummary(1000, 1000, 0).state).toBe("paid");
    expect(paymentSummary(1000, 1000, 1000).state).toBe("unpaid");
  });
  it("caps refunds at the payment amount", () => {
    expect(maxRefundable(1000, 300)).toBe(700);
    expect(maxRefundable(1000, 1500)).toBe(0);
  });
  it("splits tax-inclusive totals", () => {
    expect(invoiceBreakdown(105000, 5)).toEqual({ subtotal: 100000, tax: 5000, total: 105000 });
  });
});

describe("booking rules", () => {
  it("only allows valid status transitions", () => {
    expect(canTransition("pending", "confirmed")).toBe(true);
    expect(canTransition("confirmed", "completed")).toBe(true);
    expect(canTransition("cancelled", "confirmed")).toBe(false);
    expect(canTransition("completed", "cancelled")).toBe(false);
    expect(canTransition("pending", "completed")).toBe(false);
  });
  it("applies the cancellation policy", () => {
    expect(refundPercentByPolicy(45)).toBe(100);
    expect(refundPercentByPolicy(30)).toBe(100);
    expect(refundPercentByPolicy(20)).toBe(50);
    expect(refundPercentByPolicy(14)).toBe(0);
  });
  it("counts whole days until departure", () => {
    expect(daysUntil(new Date("2027-01-31T00:00:00Z"), new Date("2027-01-01T18:00:00Z"))).toBe(30);
  });
});

describe("razorpay signatures", () => {
  const secret = "test_secret";
  it("accepts a valid checkout signature and rejects tampering", () => {
    const sig = createHmac("sha256", secret).update("order_1|pay_1").digest("hex");
    expect(verifyPaymentSignature("order_1", "pay_1", sig, secret)).toBe(true);
    expect(verifyPaymentSignature("order_1", "pay_2", sig, secret)).toBe(false);
    expect(verifyPaymentSignature("order_1", "pay_1", "zz", secret)).toBe(false);
    expect(verifyPaymentSignature("order_1", "pay_1", "", secret)).toBe(false);
  });
  it("verifies webhook bodies", () => {
    const body = '{"event":"payment.captured"}';
    const sig = createHmac("sha256", secret).update(body).digest("hex");
    expect(verifyWebhookSignature(body, sig, secret)).toBe(true);
    expect(verifyWebhookSignature(body + " ", sig, secret)).toBe(false);
  });
});

import { couponDiscount, rangesOverlap } from "./business";

describe("coupons", () => {
  const base = { percentOff: 10, amountOff: null, expiresAt: null, usageLimit: null, usedCount: 0, active: true };
  it("applies percentage and flat discounts", () => {
    expect(couponDiscount(100000, base)).toEqual({ ok: true, discount: 10000 });
    expect(couponDiscount(100000, { ...base, percentOff: null, amountOff: 5000 })).toEqual({ ok: true, discount: 5000 });
  });
  it("never discounts a booking to zero", () => {
    expect(couponDiscount(1000, { ...base, percentOff: null, amountOff: 5000 })).toEqual({ ok: true, discount: 999 });
  });
  it("rejects inactive, expired and exhausted coupons", () => {
    expect(couponDiscount(1000, { ...base, active: false }).ok).toBe(false);
    expect(couponDiscount(1000, { ...base, expiresAt: new Date("2000-01-01") }).ok).toBe(false);
    expect(couponDiscount(1000, { ...base, usageLimit: 5, usedCount: 5 }).ok).toBe(false);
    expect(couponDiscount(1000, { ...base, expiresAt: new Date("2999-01-01"), usageLimit: 5, usedCount: 4 }).ok).toBe(true);
  });
});

describe("date ranges", () => {
  const d = (s: string) => new Date(`${s}T00:00:00Z`);
  it("detects overlapping stays and trips", () => {
    expect(rangesOverlap(d("2027-01-01"), d("2027-01-05"), d("2027-01-05"), d("2027-01-08"))).toBe(true);
    expect(rangesOverlap(d("2027-01-01"), d("2027-01-05"), d("2027-01-06"), d("2027-01-08"))).toBe(false);
  });
});

import { computeSalary, workingDaysInMonth } from "./business";

describe("payroll", () => {
  it("counts Mon–Sat working days", () => {
    expect(workingDaysInMonth("2027-02")).toBe(24); // 28 days, 4 Sundays
    expect(workingDaysInMonth("2027-03")).toBe(27); // 31 days, 4 Sundays
  });
  it("deducts per absent day and never goes below zero", () => {
    expect(computeSalary(24000, "2027-02", 2)).toEqual({ workingDays: 24, absentDays: 2, deductionInr: 2000, bonusInr: 0, pfInr: 0, netInr: 22000 });
    expect(computeSalary(24000, "2027-02", 99).netInr).toBe(0);
    expect(computeSalary(24000, "2027-02", 0).netInr).toBe(24000);
    // PF is 12% of earned pay; bonus is added after
    expect(computeSalary(24000, "2027-02", 2, { pf: true, bonusInr: 1000 })).toMatchObject({ pfInr: 2640, bonusInr: 1000, netInr: 22000 - 2640 + 1000 });
  });
});
