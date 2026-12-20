import { beforeEach, describe, expect, it, vi } from "vitest";

const db = vi.hoisted(() => ({
  booking: { count: vi.fn(), create: vi.fn(), aggregate: vi.fn(), update: vi.fn() },
  departure: { findUnique: vi.fn() },
  counter: { upsert: vi.fn() },
  coupon: { findUnique: vi.fn() },
  customer: { findUnique: vi.fn() },
  referralReward: { create: vi.fn() },
  auditLog: { create: vi.fn() },
  rateLimitHit: { count: vi.fn(), create: vi.fn(), deleteMany: vi.fn() },
  $transaction: vi.fn(),
  $queryRaw: vi.fn(),
  $executeRaw: vi.fn(),
}));
vi.mock("@/lib/prisma", () => ({ prisma: db }));
vi.mock("@/lib/numbering", () => ({ nextNumber: vi.fn(async () => "TRV-2027-0001") }));
const portal = vi.hoisted(() => ({ current: { status: "anon" } as unknown }));
vi.mock("@/lib/customer-portal", () => ({ getPortal: vi.fn(async () => portal.current) }));
vi.mock("@/lib/catalog", () => ({ getCatalog: vi.fn(async () => ({ packages: [{ slug: "bali", priceFromInr: 100000 }] })) }));

import { POST } from "./route";
import { packages } from "@/lib/demo-data";

const post = (body: unknown) => POST(new Request("http://x/api", { method: "POST", body: JSON.stringify(body), headers: { "Content-Type": "application/json" } }));
const ok = { status: "ok", user: { id: "u1", email: "a@x.com", name: "A" }, customer: { id: "c1" } };
const future = new Date(Date.now() + 40 * 86400000).toISOString().slice(0, 10);

beforeEach(() => {
  vi.clearAllMocks();
  void packages;
  portal.current = { status: "anon" };
  db.rateLimitHit.count.mockResolvedValue(0);
  db.rateLimitHit.create.mockResolvedValue({});
  db.rateLimitHit.deleteMany.mockResolvedValue({});
  db.auditLog.create.mockResolvedValue({});
  db.$transaction.mockImplementation(async (arg: unknown) => (typeof arg === "function" ? (arg as (tx: unknown) => unknown)(db) : Promise.all(arg as unknown[])));
});

describe("POST /api/v1/my/bookings", () => {
  it("asks anonymous visitors to sign in", async () => {
    const r = await post({ packageSlug: "bali", adults: 2, children: 0, travelDate: future });
    expect(r.status).toBe(401);
    expect(db.booking.create).not.toHaveBeenCalled();
  });
  it("refuses unverified emails", async () => {
    portal.current = { status: "unverified", user: ok.user };
    expect((await post({ packageSlug: "bali", adults: 2, children: 0, travelDate: future })).status).toBe(403);
  });
  it("caps unpaid bookings at three", async () => {
    portal.current = ok;
    db.booking.count.mockResolvedValue(3);
    expect((await post({ packageSlug: "bali", adults: 2, children: 0, travelDate: future })).status).toBe(429);
  });
  it("prices on the server and ignores any client-sent total", async () => {
    portal.current = ok;
    db.booking.count.mockResolvedValue(0);
    db.booking.create.mockResolvedValue({ id: "b1", number: "TRV-2027-0001", totalInr: 250000 });
    const r = await post({ packageSlug: "bali", adults: 2, children: 1, travelDate: future, totalInr: 1, priceFromInr: 1 });
    expect(r.status).toBe(201);
    expect((await r.json()).redirectTo).toBe("/account/bookings/b1");
    expect(db.booking.create.mock.calls[0][0].data.totalInr).toBe(250000); // 2 adults + half-price child
    expect(db.booking.create.mock.calls[0][0].data.customerId).toBe("c1");
  });
  it("rejects unknown packages and bad input", async () => {
    portal.current = ok;
    expect((await post({ packageSlug: "nope", adults: 2, children: 0, travelDate: future })).status).toBe(404);
    expect((await post({ packageSlug: "bali", adults: 0, children: 0, travelDate: future })).status).toBe(400);
  });
  it("rejects past dates", async () => {
    portal.current = ok;
    db.booking.count.mockResolvedValue(0);
    expect((await post({ packageSlug: "bali", adults: 1, children: 0, travelDate: "2020-01-01" })).status).toBe(400);
  });
});
