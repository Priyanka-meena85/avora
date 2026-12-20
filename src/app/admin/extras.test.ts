import { beforeEach, describe, expect, it, vi } from "vitest";

const db = vi.hoisted(() => ({
  trip: { findUnique: vi.fn(), updateMany: vi.fn() },
  hotel: { findFirst: vi.fn() },
  vehicle: { findFirst: vi.fn() },
  driver: { findFirst: vi.fn() },
  transportAssignment: { findFirst: vi.fn(), create: vi.fn() },
  hotelReservation: { create: vi.fn() },
  campaign: { updateMany: vi.fn(), findUniqueOrThrow: vi.fn(), update: vi.fn() },
  newsletterSubscriber: { findMany: vi.fn(), update: vi.fn() },
  employee: { findFirst: vi.fn() },
  attendance: { upsert: vi.fn() },
  coupon: { create: vi.fn() },
  visaApplication: { findFirst: vi.fn() },
  document: { findFirst: vi.fn(), count: vi.fn(), create: vi.fn() },
  auditLog: { create: vi.fn() },
  rateLimitHit: { count: vi.fn(), create: vi.fn(), deleteMany: vi.fn() },
  $transaction: vi.fn(),
}));
vi.mock("@/lib/prisma", () => ({ prisma: db }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/email", () => ({ sendEmail: vi.fn(async () => undefined) }));

const staff = vi.hoisted(() => ({ current: null as null | { id: string; role: string } }));
const portal = vi.hoisted(() => ({ current: { status: "none" } as unknown }));
vi.mock("@/lib/admin-guard", () => ({
  getStaff: vi.fn(async () => staff.current),
  requireStaffAction: vi.fn(async () => {
    if (!staff.current) throw new Error("Not authorised.");
    return staff.current;
  }),
}));
vi.mock("@/lib/customer-portal", () => ({ getPortal: vi.fn(async () => portal.current) }));

import { assignTransport } from "./trips/actions";
import { createCoupon } from "./coupons/actions";
import { sendCampaign } from "./campaigns/actions";
import { markAttendance } from "./employees/actions";
import { POST as upload } from "../api/v1/visa/[id]/documents/route";

const form = (o: Record<string, string>) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(o)) f.set(k, v);
  return f;
};

beforeEach(() => {
  vi.clearAllMocks();
  staff.current = { id: "u1", role: "super_admin" };
  portal.current = { status: "none" };
  db.auditLog.create.mockResolvedValue({});
  db.rateLimitHit.count.mockResolvedValue(0);
  db.rateLimitHit.create.mockResolvedValue({});
  db.rateLimitHit.deleteMany.mockResolvedValue({});
  db.$transaction.mockImplementation(async (arg: unknown) => (typeof arg === "function" ? (arg as (tx: unknown) => unknown)(db) : Promise.all(arg as unknown[])));
});

describe("transport assignment", () => {
  const trip = { id: "t1", startDate: new Date("2027-01-10T00:00:00Z"), endDate: new Date("2027-01-15T00:00:00Z") };
  const input = { tripId: "t1", vehicleId: "v1", driverId: "d1", route: "Airport to hotel", date: "2027-01-11" };
  it("refuses a vehicle or driver already on another trip that day", async () => {
    db.trip.findUnique.mockResolvedValue(trip);
    db.vehicle.findFirst.mockResolvedValue({ id: "v1" });
    db.driver.findFirst.mockResolvedValue({ id: "d1" });
    db.transportAssignment.findFirst.mockResolvedValue({ id: "other" });
    const r = await assignTransport(null, form(input));
    expect(r.ok).toBe(false);
    expect(db.transportAssignment.create).not.toHaveBeenCalled();
  });
  it("rejects dates outside the trip", async () => {
    db.trip.findUnique.mockResolvedValue(trip);
    const r = await assignTransport(null, form({ ...input, date: "2027-02-01" }));
    expect(r.ok).toBe(false);
    expect(db.transportAssignment.create).not.toHaveBeenCalled();
  });
});

describe("permissions on new modules", () => {
  it("blocks staff without the permission (guard throws)", async () => {
    staff.current = null;
    expect((await createCoupon(null, form({ code: "SAVE10", percentOff: "10" }))).ok).toBe(false);
    expect(db.coupon.create).not.toHaveBeenCalled();
  });
  it("rejects a coupon that sets both percentage and flat amount", async () => {
    const r = await createCoupon(null, form({ code: "SAVE10", percentOff: "10", amountOff: "500" }));
    expect(r.ok).toBe(false);
    expect(db.coupon.create).not.toHaveBeenCalled();
  });
  it("won't mark attendance for a future date", async () => {
    const r = await markAttendance(null, form({ employeeId: "e1", date: "2999-01-01", status: "present" }));
    expect(r.ok).toBe(false);
    expect(db.attendance.upsert).not.toHaveBeenCalled();
  });
});

describe("sendCampaign", () => {
  it("does nothing when the campaign was already claimed (no double send)", async () => {
    db.campaign.updateMany.mockResolvedValue({ count: 0 });
    const r = await sendCampaign(null, form({ id: "c1" }));
    expect(r.ok).toBe(false);
    expect(db.newsletterSubscriber.findMany).not.toHaveBeenCalled();
  });
});

describe("visa document upload", () => {
  const post = (file: File | null) => {
    const f = new FormData();
    if (file) f.set("file", file);
    return upload(new Request("http://x/api", { method: "POST", body: f }), { params: Promise.resolve({ id: "v1" }) });
  };
  it("rejects anonymous users", async () => {
    staff.current = null;
    expect((await post(new File(["%PDF-1.4"], "a.pdf"))).status).toBe(401);
  });
  it("hides other customers' applications behind a 404", async () => {
    staff.current = null;
    portal.current = { status: "ok", customer: { id: "c1" }, user: { id: "u9" } };
    db.visaApplication.findFirst.mockResolvedValue(null);
    expect((await post(new File(["%PDF-1.4"], "a.pdf"))).status).toBe(404);
    expect(db.visaApplication.findFirst).toHaveBeenCalledWith({ where: { id: "v1", customerId: "c1" } });
  });
  it("rejects files that aren't PDF/JPG/PNG even if named .pdf", async () => {
    db.visaApplication.findFirst.mockResolvedValue({ id: "v1" });
    expect((await post(new File(["<script>alert(1)</script>"], "passport.pdf", { type: "application/pdf" }))).status).toBe(415);
    expect(db.document.create).not.toHaveBeenCalled();
  });
  it("stores a valid PDF with a detected type", async () => {
    db.visaApplication.findFirst.mockResolvedValue({ id: "v1" });
    db.document.count.mockResolvedValue(0);
    db.document.create.mockResolvedValue({ id: "d1" });
    const res = await post(new File(["%PDF-1.7 content"], "My Passport.pdf", { type: "text/plain" }));
    expect(res.status).toBe(201);
    expect(db.document.create.mock.calls[0][0].data).toMatchObject({ mimeType: "application/pdf", filename: "My Passport.pdf" });
  });
});
