"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { audit } from "@/lib/audit";
import { fail, guarded, ok, type ActionResult } from "@/lib/action-result";
import { requireCustomer } from "@/lib/customer-portal";
import { getCatalog } from "@/lib/catalog";
import { sendEmail } from "@/lib/email";
import { siteConfig } from "@/config/site";
import { prisma } from "@/lib/prisma";

const blank = (v: unknown) => (typeof v === "string" && v.trim() === "" ? undefined : v);

const profileSchema = z.object({
  name: z.string().trim().min(2, "Please enter your name.").max(120),
  phone: z.preprocess(blank, z.string().trim().min(6, "Phone looks too short.").max(20).optional()),
  address: z.preprocess(blank, z.string().trim().max(300).optional()),
});

export async function updateProfile(_p: ActionResult | null, form: FormData): Promise<ActionResult> {
  return guarded("account.profile", async () => {
    const { user, customer } = await requireCustomer();
    const parsed = profileSchema.safeParse(Object.fromEntries(form));
    if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Invalid input.");
    const d = parsed.data;
    await prisma.$transaction([
      prisma.user.update({ where: { id: user.id }, data: { name: d.name } }),
      prisma.customer.update({ where: { id: customer.id }, data: { name: d.name, phone: d.phone ?? null, address: d.address ?? null } }),
    ]);
    revalidatePath("/account", "layout");
    return ok("Profile saved.");
  });
}

/** Load a booking only if it belongs to the signed-in customer. */
async function ownBooking(bookingId: string, customerId: string) {
  return prisma.booking.findFirst({ where: { id: bookingId, customerId, deletedAt: null }, include: { _count: { select: { passengers: true } } } });
}

const passengerSchema = z.object({
  bookingId: z.string().min(1),
  name: z.string().trim().min(1, "Passenger name is required.").max(120),
  age: z.preprocess(blank, z.coerce.number().int().min(0).max(120).optional()),
  passportNumber: z.preprocess(blank, z.string().trim().min(5, "Passport number looks too short.").max(20).optional()),
});

export async function addMyPassenger(_p: ActionResult | null, form: FormData): Promise<ActionResult> {
  return guarded("account.addPassenger", async () => {
    const { user, customer } = await requireCustomer();
    const parsed = passengerSchema.safeParse(Object.fromEntries(form));
    if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Invalid input.");
    const b = await ownBooking(parsed.data.bookingId, customer.id);
    if (!b) return fail("Booking not found.");
    if (b.status === "cancelled" || b.status === "completed") return fail("This booking can no longer be edited.");
    if (b._count.passengers >= b.adults + b.children) return fail("All traveller slots are filled.");
    const p = await prisma.passenger.create({ data: parsed.data });
    await audit(user, "passenger.add.customer", "Booking", b.id, { passengerId: p.id });
    revalidatePath(`/account/bookings/${b.id}`);
    return ok("Traveller added.");
  });
}

export async function removeMyPassenger(_p: ActionResult | null, form: FormData): Promise<ActionResult> {
  return guarded("account.removePassenger", async () => {
    const { user, customer } = await requireCustomer();
    const id = String(form.get("id") ?? "");
    const p = await prisma.passenger.findUnique({ where: { id }, include: { booking: true } });
    // Ownership is checked via the booking, so one customer can't delete another's traveller.
    if (!p || p.booking.customerId !== customer.id) return fail("Traveller not found.");
    if (p.booking.status === "cancelled" || p.booking.status === "completed") return fail("This booking can no longer be edited.");
    await prisma.passenger.delete({ where: { id } });
    await audit(user, "passenger.remove.customer", "Booking", p.bookingId, { passengerId: id });
    revalidatePath(`/account/bookings/${p.bookingId}`);
    return ok("Traveller removed.");
  });
}

export async function requestCancellation(_p: ActionResult | null, form: FormData): Promise<ActionResult> {
  return guarded("account.cancelRequest", async () => {
    const { user, customer } = await requireCustomer();
    const bookingId = String(form.get("bookingId") ?? "");
    const reason = String(form.get("reason") ?? "").trim();
    if (reason.length < 3) return fail("Please tell us why you'd like to cancel.");
    const b = await ownBooking(bookingId, customer.id);
    if (!b) return fail("Booking not found.");
    if (b.status !== "pending" && b.status !== "confirmed") return fail("This booking can't be cancelled.");
    if (b.cancelRequestedAt) return fail("You've already asked us to cancel this booking.");
    await prisma.booking.update({ where: { id: b.id }, data: { cancelRequestedAt: new Date(), cancelRequestReason: reason.slice(0, 500) } });
    await audit(user, "booking.cancel_requested", "Booking", b.id, { number: b.number });
    // Staff finish the cancellation and any refund per the policy; tell them.
    await sendEmail({
      to: siteConfig.supportEmail,
      subject: `Cancellation requested: ${b.number}`,
      html: `<p>${customer.name.replace(/[<>&"]/g, "")} asked to cancel booking <strong>${b.number}</strong>.</p><p>Reason: ${reason.slice(0, 500).replace(/[<>&"]/g, "")}</p>`,
    }).catch((e) => console.error("[account] cancel email failed:", e));
    revalidatePath(`/account/bookings/${b.id}`);
    return ok("Request sent. Our team will confirm the cancellation and any refund.");
  });
}

export async function respondToQuotation(_p: ActionResult | null, form: FormData): Promise<ActionResult> {
  return guarded("account.quote", async () => {
    const { user, customer } = await requireCustomer();
    const id = String(form.get("id") ?? "");
    const to = z.enum(["accepted", "rejected"]).safeParse(form.get("to"));
    if (!to.success) return fail("Invalid choice.");
    const q = await prisma.quotation.findFirst({ where: { id, customerId: customer.id, deletedAt: null } });
    if (!q) return fail("Quotation not found.");
    if (q.status !== "sent") return fail("This quotation can't be changed.");
    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);
    if (q.validUntil < today) return fail("This quotation has expired. Please contact us for a new one.");
    const res = await prisma.quotation.updateMany({ where: { id, status: "sent" }, data: { status: to.data } });
    if (res.count === 0) return fail("This quotation was just updated. Refresh and retry.");
    await audit(user, `quotation.${to.data}.customer`, "Quotation", id, { number: q.number });
    revalidatePath("/account/quotations");
    return ok(to.data === "accepted" ? "Thank you! We'll be in touch to create your booking." : "Quotation declined.");
  });
}

const reviewSchema = z.object({
  bookingId: z.string().min(1),
  rating: z.coerce.number().int().min(1, "Choose a rating.").max(5),
  comment: z.preprocess(blank, z.string().trim().max(1000).optional()),
});

export async function submitReview(_p: ActionResult | null, form: FormData): Promise<ActionResult> {
  return guarded("account.review", async () => {
    const { user, customer } = await requireCustomer();
    const parsed = reviewSchema.safeParse(Object.fromEntries(form));
    if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Invalid input.");
    const b = await ownBooking(parsed.data.bookingId, customer.id);
    if (!b) return fail("Booking not found.");
    if (b.status !== "completed") return fail("You can review a trip once it's completed.");
    if (await prisma.review.findUnique({ where: { bookingId: b.id } })) return fail("You've already reviewed this trip.");
    await prisma.review.create({ data: { bookingId: b.id, customerId: customer.id, rating: parsed.data.rating, comment: parsed.data.comment ?? null } });
    await audit(user, "review.submit", "Booking", b.id, { rating: parsed.data.rating });
    revalidatePath(`/account/bookings/${b.id}`);
    return ok("Thanks for your feedback!");
  });
}

export async function toggleSaved(slug: string): Promise<{ ok: boolean; saved?: boolean }> {
  try {
    const { customer } = await requireCustomer();
    const { getPackageBySlug } = await getCatalog();
    if (!getPackageBySlug(slug)) return { ok: false };
    const existing = await prisma.savedPackage.findUnique({ where: { customerId_packageSlug: { customerId: customer.id, packageSlug: slug } } });
    if (existing) await prisma.savedPackage.delete({ where: { id: existing.id } });
    else await prisma.savedPackage.create({ data: { customerId: customer.id, packageSlug: slug } });
    revalidatePath("/account/saved");
    return { ok: true, saved: !existing };
  } catch {
    return { ok: false };
  }
}
