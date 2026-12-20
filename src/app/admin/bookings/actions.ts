"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireStaffAction } from "@/lib/admin-guard";
import { audit } from "@/lib/audit";
import { fail, guarded, ok, userError, type ActionResult } from "@/lib/action-result";
import { advanceRequired, bookingPrice, canTransition, couponDiscount, paymentSummary, type BookingStatusName } from "@/lib/business";
import { getPackageBySlug } from "@/lib/demo-data";
import { isIsoDate, toDbDate } from "@/lib/departures";
import { nextNumber } from "@/lib/numbering";
import { prisma } from "@/lib/prisma";

const todayUtc = () => {
  const d = new Date();
  d.setUTCHours(0, 0, 0, 0);
  return d;
};

const createSchema = z.object({
  customerId: z.string().min(1, "Choose a customer."),
  quotationId: z.string().optional(),
  packageSlug: z.string().min(1, "Choose a package."),
  departureId: z.string().optional(),
  travelDate: z.string().optional(),
  adults: z.coerce.number().int().min(1, "At least one adult.").max(50),
  children: z.coerce.number().int().min(0).max(50),
  couponCode: z.string().trim().toUpperCase().max(20).optional(),
});

export async function createBooking(_p: ActionResult | null, form: FormData): Promise<ActionResult> {
  return guarded("bookings.create", async () => {
    const actor = await requireStaffAction("bookings", "manage");
    const parsed = createSchema.safeParse(Object.fromEntries(form));
    if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Invalid input.");
    const d = parsed.data;
    const pkg = getPackageBySlug(d.packageSlug);
    if (!pkg) return fail("Unknown package.");
    const pax = d.adults + d.children;

    const booking = await prisma.$transaction(async (tx) => {
      const customer = await tx.customer.findFirst({ where: { id: d.customerId, deletedAt: null } });
      if (!customer) userError("Customer not found.");

      let unit = pkg.priceFromInr;
      let travelDate: Date;
      let departureId: string | null = null;

      if (d.departureId) {
        // Lock the departure row so concurrent bookings can't oversell seats.
        await tx.$queryRaw`SELECT id FROM "Departure" WHERE id = ${d.departureId} FOR UPDATE`;
        const dep = await tx.departure.findUnique({ where: { id: d.departureId } });
        if (!dep || dep.packageSlug !== pkg.slug) userError("That departure doesn't belong to this package.");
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
        const quote = await tx.quotation.findFirst({ where: { id: d.quotationId, deletedAt: null, customerId: customer.id } });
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

      return tx.booking.create({
        data: {
          number: await nextNumber("TRV", tx),
          customerId: customer.id,
          quotationId: d.quotationId || null,
          packageSlug: pkg.slug,
          departureId,
          travelDate,
          adults: d.adults,
          children: d.children,
          totalInr,
          couponCode: discountInr > 0 ? d.couponCode : null,
          discountInr,
          createdById: actor.id,
        },
      });
    });

    await audit(actor, "booking.create", "Booking", booking.id, { number: booking.number, total: booking.totalInr });
    revalidatePath("/admin/bookings");
    return ok(`Booking ${booking.number} created.`, `/admin/bookings/${booking.id}`);
  });
}

const passengerSchema = z.object({
  bookingId: z.string().min(1),
  name: z.string().trim().min(1, "Passenger name is required.").max(120),
  age: z.preprocess((v) => (v === "" ? undefined : v), z.coerce.number().int().min(0).max(120).optional()),
  passportNumber: z.preprocess((v) => (v === "" ? undefined : v), z.string().trim().min(5, "Passport number looks too short.").max(20).optional()),
});

export async function addPassenger(_p: ActionResult | null, form: FormData): Promise<ActionResult> {
  return guarded("bookings.addPassenger", async () => {
    const actor = await requireStaffAction("bookings", "manage");
    const parsed = passengerSchema.safeParse(Object.fromEntries(form));
    if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Invalid input.");
    const b = await prisma.booking.findFirst({ where: { id: parsed.data.bookingId, deletedAt: null }, include: { _count: { select: { passengers: true } } } });
    if (!b) return fail("Booking not found.");
    if (b.status === "cancelled" || b.status === "completed") return fail("This booking can no longer be edited.");
    if (b._count.passengers >= b.adults + b.children) return fail("All passenger slots are already filled.");
    const p = await prisma.passenger.create({ data: parsed.data });
    await audit(actor, "passenger.add", "Booking", b.id, { passengerId: p.id });
    revalidatePath(`/admin/bookings/${b.id}`);
    return ok("Passenger added.");
  });
}

export async function removePassenger(_p: ActionResult | null, form: FormData): Promise<ActionResult> {
  return guarded("bookings.removePassenger", async () => {
    const actor = await requireStaffAction("bookings", "manage");
    const id = String(form.get("id") ?? "");
    const p = await prisma.passenger.findUnique({ where: { id }, include: { booking: true } });
    if (!p) return fail("Passenger not found.");
    if (p.booking.status === "cancelled" || p.booking.status === "completed") return fail("This booking can no longer be edited.");
    await prisma.passenger.delete({ where: { id } });
    await audit(actor, "passenger.remove", "Booking", p.bookingId, { passengerId: id });
    revalidatePath(`/admin/bookings/${p.bookingId}`);
    return ok("Passenger removed.");
  });
}

const statusSchema = z.object({
  id: z.string().min(1),
  to: z.enum(["confirmed", "completed", "cancelled"]),
  reason: z.string().trim().max(500).optional(),
});

export async function setBookingStatus(_p: ActionResult | null, form: FormData): Promise<ActionResult> {
  return guarded("bookings.status", async () => {
    const actor = await requireStaffAction("bookings", "manage");
    const parsed = statusSchema.safeParse(Object.fromEntries(form));
    if (!parsed.success) return fail("Invalid request.");
    const { id, to, reason } = parsed.data;

    const b = await prisma.booking.findFirst({ where: { id, deletedAt: null }, include: { payments: true, refunds: true } });
    if (!b) return fail("Booking not found.");
    if (!canTransition(b.status as BookingStatusName, to)) return fail(`A ${b.status} booking can't be marked ${to}.`);

    if (to === "confirmed") {
      const paid = b.payments.filter((p) => p.status === "verified").reduce((s, p) => s + p.amountInr, 0);
      const refunded = b.refunds.filter((r) => r.status === "processed").reduce((s, r) => s + r.amountInr, 0);
      const { net } = paymentSummary(b.totalInr, paid, refunded);
      const need = advanceRequired(b.totalInr);
      if (net < need) return fail(`Collect the ${need.toLocaleString("en-IN")} advance (25%) before confirming. Verified so far: ${net.toLocaleString("en-IN")}.`);
    }
    if (to === "completed" && b.travelDate > todayUtc()) return fail("The trip hasn't started yet.");
    if (to === "cancelled" && !reason) return fail("Give a cancellation reason.");

    await prisma.booking.update({
      where: { id },
      data: { status: to, ...(to === "cancelled" ? { cancelReason: reason, cancelledAt: new Date() } : {}) },
    });
    await audit(actor, `booking.${to}`, "Booking", id, { number: b.number, reason: reason ?? null });
    revalidatePath(`/admin/bookings/${id}`);
    revalidatePath("/admin/bookings");
    return ok(`Booking ${to}.`);
  });
}
