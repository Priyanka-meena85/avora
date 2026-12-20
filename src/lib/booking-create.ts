import { randomBytes } from "node:crypto";
import type { Prisma } from "@/generated/prisma/client";
import { userError } from "@/lib/action-result";
import { bookingPrice, couponDiscount } from "@/lib/business";
import { isIsoDate, toDbDate } from "@/lib/departures";
import { nextNumber } from "@/lib/numbering";

export const REFERRAL_REWARD_INR = 500;
export const REFERRAL_FRIEND_DISCOUNT_INR = 300;
export const REFERRAL_COUPON_DAYS = 180;

export interface BookingInput {
  packageSlug: string;
  basePriceInr: number;
  departureId?: string;
  travelDate?: string;
  adults: number;
  children: number;
  quotationId?: string;
  couponCode?: string;
  referralCode?: string;
}

const todayUtc = () => {
  const d = new Date();
  d.setUTCHours(0, 0, 0, 0);
  return d;
};

/**
 * The one place bookings are priced and created (staff and customers both use it).
 * Runs inside the caller's transaction. Throws userError() for anything the user can fix.
 * Price is always computed here on the server; nothing price-related is taken from the client.
 */
export async function createBookingRecord(tx: Prisma.TransactionClient, input: BookingInput, customerId: string, createdById: string) {
  let d = input;
  const pax = d.adults + d.children;
  let unit = d.basePriceInr;
  let travelDate: Date;
  let departureId: string | null = null;

  if (d.departureId) {
    // Lock the departure row so concurrent bookings can't oversell seats.
    await tx.$queryRaw`SELECT id FROM "Departure" WHERE id = ${d.departureId} FOR UPDATE`;
    const dep = await tx.departure.findUnique({ where: { id: d.departureId } });
    if (!dep || dep.packageSlug !== d.packageSlug) userError("That departure doesn't belong to this package.");
    if (dep.date < todayUtc()) userError("That departure date has passed.");
    if (dep.seats !== null) {
      const taken = await tx.booking.aggregate({
        _sum: { adults: true, children: true },
        where: { departureId: dep.id, deletedAt: null, status: { in: ["pending", "confirmed"] } },
      });
      const used = (taken._sum.adults ?? 0) + (taken._sum.children ?? 0);
      if (used + pax > dep.seats) userError(`Only ${Math.max(0, dep.seats - used)} seat(s) left on that departure.`);
    }
    unit = dep.priceInr ?? unit;
    travelDate = dep.date;
    departureId = dep.id;
  } else {
    if (!d.travelDate || !isIsoDate(d.travelDate)) userError("Choose a departure or a travel date.");
    travelDate = toDbDate(d.travelDate);
    if (travelDate < todayUtc()) userError("Travel date can't be in the past.");
  }

  let totalInr = bookingPrice(unit, d.adults, d.children);
  if (d.quotationId) {
    const quote = await tx.quotation.findFirst({ where: { id: d.quotationId, deletedAt: null, customerId } });
    if (!quote) userError("Quotation not found for this customer.");
    if (quote.status !== "accepted") userError("Only accepted quotations can be converted.");
    const already = await tx.booking.count({ where: { quotationId: quote.id, status: { not: "cancelled" } } });
    if (already > 0) userError("This quotation already has a booking.");
    totalInr = quote.totalInr;
    if (d.couponCode) userError("Coupons can't be combined with a quotation price.");
  }

  let discountInr = 0;
  if (d.couponCode && !d.quotationId) {
    const coupon = await tx.coupon.findUnique({ where: { code: d.couponCode } });
    if (!coupon) userError("That coupon code doesn't exist.");
    const res = couponDiscount(totalInr, coupon);
    if (!res.ok) userError(res.error);
    // Atomic redemption: the WHERE clause stops two bookings both taking the last use.
    const used = await tx.$executeRaw`UPDATE "Coupon" SET "usedCount" = "usedCount" + 1 WHERE id = ${coupon.id} AND active = true AND ("usageLimit" IS NULL OR "usedCount" < "usageLimit")`;
    if (used === 0) userError("This coupon has been fully used.");
    discountInr = res.discount;
    totalInr -= discountInr;
  }

  // Referral: only a brand-new customer's first booking, never your own code, never stacked with a coupon.
  let referrerId: string | null = null;
  if (d.referralCode) {
    const referrer = await tx.customer.findUnique({ where: { referralCode: d.referralCode } });
    const prior = await tx.booking.count({ where: { customerId, status: { not: "cancelled" } } });
    if (referrer && referrer.id !== customerId && prior === 0) {
      referrerId = referrer.id;
      if (discountInr === 0 && !d.quotationId && totalInr > REFERRAL_FRIEND_DISCOUNT_INR + 1) {
        discountInr = REFERRAL_FRIEND_DISCOUNT_INR;
        totalInr -= discountInr;
        d = { ...d, couponCode: "REFERRAL" };
      }
    }
  }

  const booking = await tx.booking.create({
    data: {
      number: await nextNumber("TRV", tx),
      customerId,
      quotationId: d.quotationId || null,
      packageSlug: d.packageSlug,
      departureId,
      travelDate,
      adults: d.adults,
      children: d.children,
      totalInr,
      couponCode: discountInr > 0 ? d.couponCode : null,
      discountInr,
      createdById,
    },
  });

  if (referrerId) {
    await tx.booking.update({ where: { id: booking.id }, data: { referralCode: d.referralCode } });
    await tx.referralReward.create({ data: { referrerId, bookingId: booking.id, amountInr: REFERRAL_REWARD_INR } });
  }
  return booking;
}

/** A booking was confirmed: turn its referral reward (if any) into a single-use coupon for the referrer. Idempotent. */
export async function onBookingConfirmed(db: Prisma.TransactionClient | import("@/generated/prisma/client").PrismaClient, bookingId: string): Promise<void> {
  const reward = await db.referralReward.findUnique({ where: { bookingId } });
  if (!reward || reward.status === "earned") return;
  const code = `REF-${randomBytes(4).toString("hex").toUpperCase()}`;
  const claim = await db.referralReward.updateMany({ where: { id: reward.id, status: "pending" }, data: { status: "earned", couponCode: code } });
  if (claim.count === 0) return;
  const expiresAt = new Date(Date.now() + REFERRAL_COUPON_DAYS * 86400000);
  expiresAt.setUTCHours(0, 0, 0, 0);
  await db.coupon.create({ data: { code, amountOff: reward.amountInr, usageLimit: 1, expiresAt } });
}

export function newReferralCode(): string {
  return randomBytes(4).toString("hex").toUpperCase();
}
