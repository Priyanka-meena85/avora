import { createHmac } from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";

// --- Mocks: no database or Next runtime is touched -------------------------
const db = vi.hoisted(() => ({
  booking: { findFirst: vi.fn(), update: vi.fn() },
  payment: { create: vi.fn(), findUnique: vi.fn(), updateMany: vi.fn(), aggregate: vi.fn() },
  refund: { aggregate: vi.fn(), create: vi.fn() },
  auditLog: { create: vi.fn() },
  rateLimitHit: { count: vi.fn(), create: vi.fn(), deleteMany: vi.fn() },
  $transaction: vi.fn(),
  $queryRaw: vi.fn(),
}));
vi.mock("@/lib/prisma", () => ({ prisma: db }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

const staff = vi.hoisted(() => ({ current: null as null | { id: string; email: string; name: string; role: string } }));
vi.mock("@/lib/admin-guard", () => ({
  getStaff: vi.fn(async () => staff.current),
  requireStaffAction: vi.fn(async () => {
    if (!staff.current) throw new Error("Not authorised.");
    return staff.current;
  }),
}));

import { recordPayment, requestRefund } from "./payments/actions";
import { setBookingStatus } from "./bookings/actions";
import { POST as verify } from "../api/v1/payments/verify/route";
import { POST as webhook } from "../api/v1/payments/webhook/route";

const form = (o: Record<string, string>) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(o)) f.set(k, v);
  return f;
};
const SECRET = "test_secret";
const sign = (body: string) => createHmac("sha256", SECRET).update(body).digest("hex");
const req = (body: string, headers: Record<string, string> = {}) => new Request("http://x/api", { method: "POST", body, headers });

beforeEach(() => {
  vi.clearAllMocks();
  staff.current = { id: "u1", email: "a@x.com", name: "A", role: "accountant" };
  db.auditLog.create.mockResolvedValue({});
  db.rateLimitHit.count.mockResolvedValue(0);
  db.rateLimitHit.create.mockResolvedValue({});
  db.rateLimitHit.deleteMany.mockResolvedValue({});
  db.$transaction.mockImplementation(async (arg: unknown) => (typeof arg === "function" ? (arg as (tx: unknown) => unknown)(db) : Promise.all(arg as unknown[])));
  process.env.RAZORPAY_KEY_SECRET = SECRET;
  process.env.RAZORPAY_WEBHOOK_SECRET = SECRET;
});

describe("recordPayment", () => {
  const base = { bookingId: "b1", amountInr: "5000", method: "upi", idempotencyKey: "key-12345678" };
  const booking = { id: "b1", number: "TRV-2026-0001", totalInr: 10000, status: "pending", deletedAt: null };

  it("refuses unauthenticated or unauthorised users", async () => {
    staff.current = null;
    expect(await recordPayment(null, form(base))).toEqual({ ok: false, error: "Not authorised." });
    expect(db.payment.create).not.toHaveBeenCalled();
  });

  it("rejects an amount larger than the balance due", async () => {
    db.booking.findFirst.mockResolvedValue(booking);
    db.payment.aggregate.mockResolvedValue({ _sum: { amountInr: 8000 } });
    db.refund.aggregate.mockResolvedValue({ _sum: { amountInr: 0 } });
    const r = await recordPayment(null, form(base));
    expect(r.ok).toBe(false);
    expect(db.payment.create).not.toHaveBeenCalled();
  });

  it("refuses payments on cancelled bookings", async () => {
    db.booking.findFirst.mockResolvedValue({ ...booking, status: "cancelled" });
    expect((await recordPayment(null, form(base))).ok).toBe(false);
  });

  it("records a valid payment and audits it", async () => {
    db.booking.findFirst.mockResolvedValue(booking);
    db.payment.aggregate.mockResolvedValue({ _sum: { amountInr: 0 } });
    db.refund.aggregate.mockResolvedValue({ _sum: { amountInr: 0 } });
    db.payment.create.mockResolvedValue({ id: "p1" });
    expect((await recordPayment(null, form(base))).ok).toBe(true);
    expect(db.payment.create.mock.calls[0][0].data).toMatchObject({ amountInr: 5000, status: "verified", idempotencyKey: "key-12345678" });
    expect(db.auditLog.create).toHaveBeenCalled();
  });

  it("treats a repeated idempotency key as already recorded", async () => {
    db.booking.findFirst.mockResolvedValue(booking);
    db.payment.aggregate.mockResolvedValue({ _sum: { amountInr: 0 } });
    db.refund.aggregate.mockResolvedValue({ _sum: { amountInr: 0 } });
    db.payment.create.mockRejectedValue(Object.assign(new Error("dup"), { code: "P2002" }));
    const r = await recordPayment(null, form(base));
    expect(r).toEqual({ ok: true, message: "That payment was already recorded." });
  });

  it("rejects non-whole and non-positive amounts", async () => {
    expect((await recordPayment(null, form({ ...base, amountInr: "12.5" }))).ok).toBe(false);
    expect((await recordPayment(null, form({ ...base, amountInr: "0" }))).ok).toBe(false);
    expect((await recordPayment(null, form({ ...base, method: "razorpay" }))).ok).toBe(false);
  });
});

describe("requestRefund", () => {
  it("blocks refunds above the refundable amount", async () => {
    db.payment.findUnique.mockResolvedValue({ id: "p1", bookingId: "b1", amountInr: 1000, status: "verified" });
    db.refund.aggregate.mockResolvedValue({ _sum: { amountInr: 700 } });
    const r = await requestRefund(null, form({ paymentId: "p1", amountInr: "400", reason: "Cancelled trip" }));
    expect(r).toMatchObject({ ok: false });
    expect(db.refund.create).not.toHaveBeenCalled();
  });
  it("allows a refund within the cap", async () => {
    db.payment.findUnique.mockResolvedValue({ id: "p1", bookingId: "b1", amountInr: 1000, status: "verified" });
    db.refund.aggregate.mockResolvedValue({ _sum: { amountInr: 700 } });
    db.refund.create.mockResolvedValue({ id: "r1", bookingId: "b1" });
    expect((await requestRefund(null, form({ paymentId: "p1", amountInr: "300", reason: "Cancelled trip" }))).ok).toBe(true);
  });
  it("only refunds verified payments", async () => {
    db.payment.findUnique.mockResolvedValue({ id: "p1", bookingId: "b1", amountInr: 1000, status: "pending" });
    expect((await requestRefund(null, form({ paymentId: "p1", amountInr: "100", reason: "oops oops" }))).ok).toBe(false);
  });
});

describe("setBookingStatus", () => {
  beforeEach(() => {
    staff.current = { id: "u2", email: "s@x.com", name: "S", role: "sales" };
  });
  const pending = (paid: number) => ({
    id: "b1", number: "TRV-2026-0001", status: "pending", totalInr: 100000, travelDate: new Date("2099-01-01"),
    payments: paid ? [{ status: "verified", amountInr: paid }] : [], refunds: [],
  });

  it("won't confirm without the 25% advance", async () => {
    db.booking.findFirst.mockResolvedValue(pending(10000));
    expect((await setBookingStatus(null, form({ id: "b1", to: "confirmed" }))).ok).toBe(false);
    expect(db.booking.update).not.toHaveBeenCalled();
  });
  it("confirms once the advance is verified", async () => {
    db.booking.findFirst.mockResolvedValue(pending(25000));
    expect((await setBookingStatus(null, form({ id: "b1", to: "confirmed" }))).ok).toBe(true);
    expect(db.booking.update).toHaveBeenCalled();
  });
  it("ignores unverified payments when checking the advance", async () => {
    db.booking.findFirst.mockResolvedValue({ ...pending(0), payments: [{ status: "pending", amountInr: 90000 }] });
    expect((await setBookingStatus(null, form({ id: "b1", to: "confirmed" }))).ok).toBe(false);
  });
  it("requires a reason to cancel and blocks illegal transitions", async () => {
    db.booking.findFirst.mockResolvedValue(pending(0));
    expect((await setBookingStatus(null, form({ id: "b1", to: "cancelled" }))).ok).toBe(false);
    expect((await setBookingStatus(null, form({ id: "b1", to: "completed" }))).ok).toBe(false);
    db.booking.findFirst.mockResolvedValue({ ...pending(0), status: "cancelled" });
    expect((await setBookingStatus(null, form({ id: "b1", to: "confirmed", reason: "x" }))).ok).toBe(false);
  });
  it("refuses callers without booking permission", async () => {
    staff.current = null;
    expect(await setBookingStatus(null, form({ id: "b1", to: "cancelled", reason: "x" }))).toEqual({ ok: false, error: "Not authorised." });
  });
});

describe("POST /api/v1/payments/verify", () => {
  const body = (sig: string) => JSON.stringify({ razorpay_order_id: "order_1", razorpay_payment_id: "pay_1", razorpay_signature: sig });
  it("rejects a forged signature and does not mark the payment paid", async () => {
    db.payment.findUnique.mockResolvedValue({ id: "p1", status: "pending" });
    const res = await verify(req(body("deadbeef")));
    expect(res.status).toBe(400);
    expect(db.payment.updateMany).not.toHaveBeenCalled();
  });
  it("marks a pending payment verified on a valid signature", async () => {
    db.payment.findUnique.mockResolvedValue({ id: "p1", status: "pending" });
    db.payment.updateMany.mockResolvedValue({ count: 1 });
    const res = await verify(req(body(createHmac("sha256", SECRET).update("order_1|pay_1").digest("hex"))));
    expect(res.status).toBe(200);
    expect(db.payment.updateMany.mock.calls[0][0]).toMatchObject({ where: { id: "p1", status: "pending" }, data: { status: "verified" } });
  });
  it("404s an unknown order and 429s when rate limited", async () => {
    db.payment.findUnique.mockResolvedValue(null);
    expect((await verify(req(body("aa")))).status).toBe(404);
    db.rateLimitHit.count.mockResolvedValue(999);
    expect((await verify(req(body("aa")))).status).toBe(429);
  });
});

describe("POST /api/v1/payments/webhook", () => {
  const event = (event: string, amount = 500000) => JSON.stringify({ event, payload: { payment: { entity: { id: "pay_1", order_id: "order_1", amount } } } });
  it("rejects bad signatures", async () => {
    const res = await webhook(req(event("payment.captured"), { "x-razorpay-signature": "00" }));
    expect(res.status).toBe(400);
    expect(db.payment.updateMany).not.toHaveBeenCalled();
  });
  it("verifies a captured payment whose amount matches", async () => {
    db.payment.findUnique.mockResolvedValue({ id: "p1", amountInr: 5000, status: "pending" });
    const raw = event("payment.captured");
    expect((await webhook(req(raw, { "x-razorpay-signature": sign(raw) }))).status).toBe(200);
    expect(db.payment.updateMany).toHaveBeenCalled();
  });
  it("ignores a captured event with a mismatched amount", async () => {
    db.payment.findUnique.mockResolvedValue({ id: "p1", amountInr: 5000, status: "pending" });
    const raw = event("payment.captured", 100);
    await webhook(req(raw, { "x-razorpay-signature": sign(raw) }));
    expect(db.payment.updateMany).not.toHaveBeenCalled();
  });
});
