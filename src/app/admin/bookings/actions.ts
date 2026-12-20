"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireStaffAction } from "@/lib/admin-guard";
import { audit } from "@/lib/audit";
import { fail, guarded, ok, userError, type ActionResult } from "@/lib/action-result";
import { advanceRequired, canTransition, paymentSummary, type BookingStatusName } from "@/lib/business";
import { getCatalog } from "@/lib/catalog";
import { createBookingRecord, onBookingConfirmed } from "@/lib/booking-create";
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
  referralCode: z.string().trim().toUpperCase().max(20).optional(),
});

export async function createBooking(_p: ActionResult | null, form: FormData): Promise<ActionResult> {
  const { getPackageBySlug } = await getCatalog();
  return guarded("bookings.create", async () => {
    const actor = await requireStaffAction("bookings", "manage");
    const parsed = createSchema.safeParse(Object.fromEntries(form));
    if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Invalid input.");
    const d = parsed.data;
    const pkg = getPackageBySlug(d.packageSlug);
    if (!pkg) return fail("Unknown package.");
    const booking = await prisma.$transaction(async (tx) => {
      const customer = await tx.customer.findFirst({ where: { id: d.customerId, deletedAt: null } });
      if (!customer) userError("Customer not found.");
      return createBookingRecord(tx, { ...d, packageSlug: pkg.slug, basePriceInr: pkg.priceFromInr }, customer.id, actor.id);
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
    if (to === "confirmed") await onBookingConfirmed(prisma, id).catch((e) => console.error("[referral] reward failed:", e));
    revalidatePath(`/admin/bookings/${id}`);
    revalidatePath("/admin/bookings");
    return ok(`Booking ${to}.`);
  });
}
