import { beforeEach, describe, expect, it, vi } from "vitest";

const db = vi.hoisted(() => ({
  booking: { findFirst: vi.fn(), update: vi.fn(), updateMany: vi.fn() },
  passenger: { findUnique: vi.fn(), create: vi.fn(), delete: vi.fn() },
  quotation: { findFirst: vi.fn(), updateMany: vi.fn() },
  review: { findUnique: vi.fn(), create: vi.fn() },
  payment: { create: vi.fn(), findUnique: vi.fn(), aggregate: vi.fn() },
  refund: { aggregate: vi.fn() },
  auditLog: { create: vi.fn() },
}));
vi.mock("@/lib/prisma", () => ({ prisma: db }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
const mail = vi.hoisted(() => ({ sendEmail: vi.fn(async () => {}) }));
vi.mock("@/lib/email", () => mail);
const rzp = vi.hoisted(() => ({ createRazorpayOrder: vi.fn(async () => ({ id: "order_9" })) }));
vi.mock("@/lib/razorpay", () => rzp);

const portal = vi.hoisted(() => ({ current: null as null | { user: { id: string; name: string; email: string }; customer: { id: string; name: string } } }));
vi.mock("@/lib/customer-portal", () => ({
  requireCustomer: vi.fn(async () => {
    if (!portal.current) throw new Error("Not authorised.");
    return portal.current;
  }),
}));

import { addMyPassenger, removeMyPassenger, requestCancellation, respondToQuotation, submitReview } from "./actions";
import { afterPaymentVerified, startRazorpayPayment } from "@/lib/payments";

const form = (o: Record<string, string>) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(o)) f.set(k, v);
  return f;
};

beforeEach(() => {
  vi.clearAllMocks();
  portal.current = { user: { id: "u1", name: "Asha", email: "asha@x.com" }, customer: { id: "c1", name: "Asha" } };
  db.auditLog.create.mockResolvedValue({});
});

describe("customer portal ownership", () => {
  it("requires a signed-in verified customer", async () => {
    portal.current = null;
    expect(await requestCancellation(null, form({ bookingId: "b1", reason: "change of plans" }))).toEqual({ ok: false, error: "Not authorised." });
  });

  it("only ever looks bookings up scoped to the signed-in customer", async () => {
    db.booking.findFirst.mockResolvedValue(null);
    const r = await addMyPassenger(null, form({ bookingId: "someone-elses", name: "Eve" }));
    expect(r).toMatchObject({ ok: false });
    expect(db.booking.findFirst.mock.calls[0][0].where).toMatchObject({ id: "someone-elses", customerId: "c1" });
    expect(db.passenger.create).not.toHaveBeenCalled();
  });

  it("won't delete another customer's traveller", async () => {
    db.passenger.findUnique.mockResolvedValue({ id: "p1", bookingId: "b9", booking: { customerId: "c2", status: "pending" } });
    expect((await removeMyPassenger(null, form({ id: "p1" }))).ok).toBe(false);
    expect(db.passenger.delete).not.toHaveBeenCalled();
  });

  it("adds a traveller to their own booking until slots are full", async () => {
    db.booking.findFirst.mockResolvedValue({ id: "b1", status: "pending", adults: 2, children: 0, _count: { passengers: 1 } });
    db.passenger.create.mockResolvedValue({ id: "p1" });
    expect((await addMyPassenger(null, form({ bookingId: "b1", name: "Asha" }))).ok).toBe(true);
    db.booking.findFirst.mockResolvedValue({ id: "b1", status: "pending", adults: 2, children: 0, _count: { passengers: 2 } });
    expect((await addMyPassenger(null, form({ bookingId: "b1", name: "Extra" }))).ok).toBe(false);
  });
});

describe("cancellation requests", () => {
  const b = (o = {}) => ({ id: "b1", number: "TRV-2026-0001", status: "confirmed", cancelRequestedAt: null, _count: { passengers: 0 }, ...o });
  it("records a request and notifies the team", async () => {
    db.booking.findFirst.mockResolvedValue(b());
    expect((await requestCancellation(null, form({ bookingId: "b1", reason: "Family emergency" }))).ok).toBe(true);
    expect(db.booking.update.mock.calls[0][0].data).toHaveProperty("cancelRequestedAt");
    expect(mail.sendEmail).toHaveBeenCalled();
  });
  it("rejects blank reasons, repeats and finished bookings", async () => {
    expect((await requestCancellation(null, form({ bookingId: "b1", reason: " " }))).ok).toBe(false);
    db.booking.findFirst.mockResolvedValue(b({ cancelRequestedAt: new Date() }));
    expect((await requestCancellation(null, form({ bookingId: "b1", reason: "again please" }))).ok).toBe(false);
    db.booking.findFirst.mockResolvedValue(b({ status: "completed" }));
    expect((await requestCancellation(null, form({ bookingId: "b1", reason: "too late" }))).ok).toBe(false);
  });
});

describe("quotation responses", () => {
  const q = (o = {}) => ({ id: "q1", number: "QUO-2026-0001", status: "sent", validUntil: new Date("2999-01-01"), ...o });
  it("accepts a live sent quotation", async () => {
    db.quotation.findFirst.mockResolvedValue(q());
    db.quotation.updateMany.mockResolvedValue({ count: 1 });
    expect((await respondToQuotation(null, form({ id: "q1", to: "accepted" }))).ok).toBe(true);
    expect(db.quotation.findFirst.mock.calls[0][0].where).toMatchObject({ customerId: "c1" });
  });
  it("refuses expired, non-sent, and bogus choices", async () => {
    db.quotation.findFirst.mockResolvedValue(q({ validUntil: new Date("2000-01-01") }));
    expect((await respondToQuotation(null, form({ id: "q1", to: "accepted" }))).ok).toBe(false);
    db.quotation.findFirst.mockResolvedValue(q({ status: "draft" }));
    expect((await respondToQuotation(null, form({ id: "q1", to: "accepted" }))).ok).toBe(false);
    expect((await respondToQuotation(null, form({ id: "q1", to: "draft" }))).ok).toBe(false);
  });
});

describe("reviews", () => {
  const done = { id: "b1", status: "completed", _count: { passengers: 0 } };
  it("only for completed bookings, once, rating 1-5", async () => {
    db.booking.findFirst.mockResolvedValue({ ...done, status: "confirmed" });
    expect((await submitReview(null, form({ bookingId: "b1", rating: "5" }))).ok).toBe(false);
    db.booking.findFirst.mockResolvedValue(done);
    expect((await submitReview(null, form({ bookingId: "b1", rating: "9" }))).ok).toBe(false);
    db.review.findUnique.mockResolvedValue({ id: "r" });
    expect((await submitReview(null, form({ bookingId: "b1", rating: "5" }))).ok).toBe(false);
    db.review.findUnique.mockResolvedValue(null);
    db.review.create.mockResolvedValue({});
    expect((await submitReview(null, form({ bookingId: "b1", rating: "4", comment: "Lovely" }))).ok).toBe(true);
  });
});

describe("gateway payments", () => {
  it("refuses to start a payment on a booking the customer doesn't own", async () => {
    db.booking.findFirst.mockResolvedValue(null);
    const r = await startRazorpayPayment("b-other", 1000, { id: "u1", email: "a@x.com" }, "c1");
    expect(r).toMatchObject({ ok: false, status: 404 });
    expect(db.booking.findFirst.mock.calls[0][0].where).toMatchObject({ customerId: "c1" });
    expect(rzp.createRazorpayOrder).not.toHaveBeenCalled();
  });
  it("rejects amounts above the balance and creates a pending payment otherwise", async () => {
    db.booking.findFirst.mockResolvedValue({ id: "b1", number: "TRV-2026-0001", totalInr: 10000, status: "pending" });
    db.payment.aggregate.mockResolvedValue({ _sum: { amountInr: 0 } });
    db.refund.aggregate.mockResolvedValue({ _sum: { amountInr: 0 } });
    expect(await startRazorpayPayment("b1", 20000, { id: "u1", email: "a@x.com" }, "c1")).toMatchObject({ ok: false, status: 400 });
    db.payment.create.mockResolvedValue({ id: "p1" });
    const ok = await startRazorpayPayment("b1", 2500, { id: "u1", email: "a@x.com" }, "c1");
    expect(ok).toMatchObject({ ok: true, orderId: "order_9" });
    expect(db.payment.create.mock.calls[0][0].data).toMatchObject({ status: "pending", method: "razorpay", amountInr: 2500 });
  });
  it("auto-confirms a pending booking once the advance is verified, and emails a receipt", async () => {
    db.payment.findUnique.mockResolvedValue({ id: "p1", status: "verified", amountInr: 25000, booking: { id: "b1", number: "TRV-2026-0001", status: "pending", totalInr: 100000, customer: { name: "Asha", email: "a@x.com" } } });
    db.payment.aggregate.mockResolvedValue({ _sum: { amountInr: 25000 } });
    db.refund.aggregate.mockResolvedValue({ _sum: { amountInr: 0 } });
    db.booking.updateMany.mockResolvedValue({ count: 1 });
    await afterPaymentVerified("p1");
    expect(db.booking.updateMany).toHaveBeenCalledWith(expect.objectContaining({ data: { status: "confirmed" } }));
    expect(mail.sendEmail).toHaveBeenCalled();
  });
  it("leaves the booking pending when the advance isn't covered", async () => {
    db.payment.findUnique.mockResolvedValue({ id: "p1", status: "verified", amountInr: 5000, booking: { id: "b1", number: "TRV-2026-0001", status: "pending", totalInr: 100000, customer: { name: "Asha", email: "a@x.com" } } });
    db.payment.aggregate.mockResolvedValue({ _sum: { amountInr: 5000 } });
    db.refund.aggregate.mockResolvedValue({ _sum: { amountInr: 0 } });
    await afterPaymentVerified("p1");
    expect(db.booking.updateMany).not.toHaveBeenCalled();
  });
});
