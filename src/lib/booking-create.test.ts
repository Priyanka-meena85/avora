import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/numbering", () => ({ nextNumber: vi.fn(async () => "TRV-2027-0001") }));
import { createBookingRecord, onBookingConfirmed } from "./booking-create";

const tx = {
  booking: { count: vi.fn(), create: vi.fn(), update: vi.fn(), aggregate: vi.fn() },
  customer: { findUnique: vi.fn() },
  referralReward: { create: vi.fn(), findUnique: vi.fn(), updateMany: vi.fn() },
  coupon: { create: vi.fn() },
  $queryRaw: vi.fn(),
  $executeRaw: vi.fn(),
};
const future = new Date(Date.now() + 40 * 86400000).toISOString().slice(0, 10);
const input = { packageSlug: "bali", basePriceInr: 100000, adults: 2, children: 0, travelDate: future, referralCode: "ABCD1234" };

beforeEach(() => {
  vi.clearAllMocks();
  tx.booking.create.mockImplementation(async ({ data }: { data: object }) => ({ id: "b1", ...data }));
});

describe("referrals", () => {
  it("gives a first-time customer ₹300 off and queues a reward for the referrer", async () => {
    tx.customer.findUnique.mockResolvedValue({ id: "ref1" });
    tx.booking.count.mockResolvedValue(0);
    const b = await createBookingRecord(tx as never, input, "c1", "u1");
    expect(b.totalInr).toBe(200000 - 300);
    expect(b.discountInr).toBe(300);
    expect(tx.referralReward.create).toHaveBeenCalledWith({ data: { referrerId: "ref1", bookingId: "b1", amountInr: 500 } });
  });
  it("ignores your own code and returning customers", async () => {
    tx.customer.findUnique.mockResolvedValue({ id: "c1" });
    tx.booking.count.mockResolvedValue(0);
    expect((await createBookingRecord(tx as never, input, "c1", "u1")).discountInr).toBe(0);
    tx.customer.findUnique.mockResolvedValue({ id: "ref1" });
    tx.booking.count.mockResolvedValue(2);
    expect((await createBookingRecord(tx as never, input, "c1", "u1")).discountInr).toBe(0);
    expect(tx.referralReward.create).not.toHaveBeenCalled();
  });
  it("creates an expiring single-use coupon when the booking is confirmed, only once", async () => {
    tx.referralReward.findUnique.mockResolvedValue({ id: "r1", status: "pending", amountInr: 500 });
    tx.referralReward.updateMany.mockResolvedValueOnce({ count: 1 }).mockResolvedValueOnce({ count: 0 });
    await onBookingConfirmed(tx as never, "b1");
    expect(tx.coupon.create.mock.calls[0][0].data).toMatchObject({ amountOff: 500, usageLimit: 1 });
    expect(tx.coupon.create.mock.calls[0][0].data.expiresAt).toBeInstanceOf(Date);
    await onBookingConfirmed(tx as never, "b1");
    expect(tx.coupon.create).toHaveBeenCalledTimes(1);
  });
});
