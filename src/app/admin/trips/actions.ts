"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireStaffAction } from "@/lib/admin-guard";
import { audit } from "@/lib/audit";
import { fail, guarded, ok, type ActionResult } from "@/lib/action-result";
import { getPackageBySlug } from "@/lib/demo-data";
import { sendEmail } from "@/lib/email";
import { prisma } from "@/lib/prisma";
import type { Prisma } from "@/generated/prisma/client";

export interface TripDay {
  title: string;
  details: string;
  hotel: string;
  transport: string;
}

const addDays = (d: Date, n: number) => new Date(d.getTime() + n * 86400000);

export async function createTrip(_p: ActionResult | null, form: FormData): Promise<ActionResult> {
  return guarded("trips.create", async () => {
    const actor = await requireStaffAction("trips", "manage");
    const bookingId = String(form.get("bookingId") ?? "");
    const booking = await prisma.booking.findFirst({ where: { id: bookingId, deletedAt: null }, include: { trip: true } });
    if (!booking) return fail("Booking not found.");
    if (booking.status !== "confirmed") return fail("Trips are created for confirmed bookings.");
    if (booking.trip) return ok("A trip already exists.", `/admin/trips/${booking.trip.id}`);

    const pkg = getPackageBySlug(booking.packageSlug);
    const length = pkg?.durationDays ?? 1;
    const days: TripDay[] = Array.from({ length }, (_, i) => ({
      title: i === 0 ? "Arrival" : i === length - 1 ? "Departure" : `Day ${i + 1}`,
      details: "",
      hotel: "",
      transport: "",
    }));
    const trip = await prisma.trip.create({
      data: { bookingId, startDate: booking.travelDate, endDate: addDays(booking.travelDate, length - 1), days: days as unknown as Prisma.InputJsonValue },
    });
    await audit(actor, "trip.create", "Trip", trip.id, { booking: booking.number });
    revalidatePath("/admin/trips");
    return ok("Trip created.", `/admin/trips/${trip.id}`);
  });
}

const tripSchema = z.object({
  id: z.string().min(1),
  coordinatorId: z.string().optional(),
  notes: z.string().trim().max(2000).optional(),
});

export async function saveTrip(_p: ActionResult | null, form: FormData): Promise<ActionResult> {
  return guarded("trips.save", async () => {
    const actor = await requireStaffAction("trips", "manage");
    const parsed = tripSchema.safeParse(Object.fromEntries(form));
    if (!parsed.success) return fail("Invalid input.");
    const trip = await prisma.trip.findUnique({ where: { id: parsed.data.id } });
    if (!trip) return fail("Trip not found.");
    const count = (trip.days as unknown as TripDay[]).length;

    const days: TripDay[] = Array.from({ length: count }, (_, i) => ({
      title: String(form.get(`title_${i}`) ?? "").trim().slice(0, 150),
      details: String(form.get(`details_${i}`) ?? "").trim().slice(0, 2000),
      hotel: String(form.get(`hotel_${i}`) ?? "").trim().slice(0, 150),
      transport: String(form.get(`transport_${i}`) ?? "").trim().slice(0, 150),
    }));

    let coordinatorId: string | null = null;
    if (parsed.data.coordinatorId) {
      const c = await prisma.user.findFirst({ where: { id: parsed.data.coordinatorId, isAdmin: true, role: { in: ["tour_manager", "super_admin"] } } });
      if (!c) return fail("Invalid coordinator.");
      coordinatorId = c.id;
    }
    await prisma.trip.update({ where: { id: trip.id }, data: { days: days as unknown as Prisma.InputJsonValue, coordinatorId, notes: parsed.data.notes || null } });
    await audit(actor, "trip.update", "Trip", trip.id);
    revalidatePath(`/admin/trips/${trip.id}`);
    return ok("Trip saved.");
  });
}

const NEXT: Record<string, string> = { upcoming: "ongoing", ongoing: "completed" };

export async function advanceTrip(_p: ActionResult | null, form: FormData): Promise<ActionResult> {
  return guarded("trips.advance", async () => {
    const actor = await requireStaffAction("trips", "manage");
    const id = String(form.get("id") ?? "");
    const trip = await prisma.trip.findUnique({ where: { id }, include: { booking: { include: { customer: true } } } });
    if (!trip) return fail("Trip not found.");
    const to = NEXT[trip.status];
    if (!to) return fail("This trip is already completed.");

    const res = await prisma.trip.updateMany({ where: { id, status: trip.status }, data: { status: to as "ongoing" | "completed" } });
    if (res.count === 0) return fail("Someone else just updated this trip. Refresh and retry.");

    let extra = "";
    if (to === "completed") {
      await prisma.booking.updateMany({ where: { id: trip.bookingId, status: "confirmed" }, data: { status: "completed" } });
      const email = trip.booking.customer.email;
      if (email && !trip.feedbackSentAt) {
        await sendEmail({
          to: email,
          subject: "How was your trip?",
          html: `<p>Hello ${trip.booking.customer.name.replace(/[<>&"]/g, "")},</p><p>We hope you had a wonderful journey. We'd love to hear how it went — simply reply to this email with your feedback.</p>`,
        });
        await prisma.trip.update({ where: { id }, data: { feedbackSentAt: new Date() } });
        extra = " Feedback request emailed.";
      }
    }
    await audit(actor, `trip.${to}`, "Trip", id);
    revalidatePath(`/admin/trips/${id}`);
    revalidatePath("/admin/trips");
    return ok(`Trip marked ${to}.${extra}`);
  });
}
