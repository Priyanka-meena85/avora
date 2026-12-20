"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireStaffAction } from "@/lib/admin-guard";
import { audit } from "@/lib/audit";
import { fail, guarded, ok, type ActionResult } from "@/lib/action-result";
import { getCatalog } from "@/lib/catalog";
import { isIsoDate, toDbDate } from "@/lib/departures";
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
  const { getPackageBySlug } = await getCatalog();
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

// ---- Hotel reservations & transport assignments ---------------------------------

const resSchema = z.object({
  tripId: z.string().min(1),
  hotelId: z.string().min(1, "Choose a hotel."),
  checkIn: z.string().refine(isIsoDate, "Choose a check-in date."),
  checkOut: z.string().refine(isIsoDate, "Choose a check-out date."),
  rooms: z.coerce.number().int().min(1).max(50),
  notes: z.string().trim().max(300).optional(),
});

export async function addReservation(_p: ActionResult | null, form: FormData): Promise<ActionResult> {
  return guarded("trips.reservation", async () => {
    const actor = await requireStaffAction("trips", "manage");
    const parsed = resSchema.safeParse(Object.fromEntries(form));
    if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Invalid input.");
    const d = parsed.data;
    if (d.checkOut <= d.checkIn) return fail("Check-out must be after check-in.");
    const [trip, hotel] = await Promise.all([prisma.trip.findUnique({ where: { id: d.tripId } }), prisma.hotel.findFirst({ where: { id: d.hotelId, active: true } })]);
    if (!trip) return fail("Trip not found.");
    if (!hotel) return fail("Hotel not found or inactive.");
    const inD = toDbDate(d.checkIn);
    const outD = toDbDate(d.checkOut);
    if (inD < trip.startDate || outD > addDays(trip.endDate, 1)) return fail("Stay dates must fall within the trip dates.");
    const r = await prisma.hotelReservation.create({ data: { tripId: trip.id, hotelId: hotel.id, checkIn: inD, checkOut: outD, rooms: d.rooms, notes: d.notes || null } });
    await audit(actor, "trip.reservation.add", "Trip", trip.id, { reservationId: r.id, hotel: hotel.name });
    revalidatePath(`/admin/trips/${trip.id}`);
    return ok("Hotel reserved.");
  });
}

const transSchema = z.object({
  tripId: z.string().min(1),
  vehicleId: z.string().min(1, "Choose a vehicle."),
  driverId: z.string().optional(),
  route: z.string().trim().min(2, "Describe the route.").max(200),
  date: z.string().refine(isIsoDate, "Choose a date."),
});

export async function assignTransport(_p: ActionResult | null, form: FormData): Promise<ActionResult> {
  return guarded("trips.transport", async () => {
    const actor = await requireStaffAction("trips", "manage");
    const parsed = transSchema.safeParse(Object.fromEntries(form));
    if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Invalid input.");
    const d = parsed.data;
    const trip = await prisma.trip.findUnique({ where: { id: d.tripId } });
    if (!trip) return fail("Trip not found.");
    const date = toDbDate(d.date);
    if (date < trip.startDate || date > trip.endDate) return fail("Date must fall within the trip dates.");
    const vehicle = await prisma.vehicle.findFirst({ where: { id: d.vehicleId, active: true } });
    if (!vehicle) return fail("Vehicle not found or inactive.");
    if (d.driverId && !(await prisma.driver.findFirst({ where: { id: d.driverId, active: true } }))) return fail("Driver not found or inactive.");

    // A vehicle or driver can only be on one trip per day.
    const clash = await prisma.transportAssignment.findFirst({
      where: { date, tripId: { not: trip.id }, OR: [{ vehicleId: vehicle.id }, ...(d.driverId ? [{ driverId: d.driverId }] : [])] },
    });
    if (clash) return fail("That vehicle or driver is already assigned to another trip on this date.");

    const a = await prisma.transportAssignment.create({ data: { tripId: trip.id, vehicleId: vehicle.id, driverId: d.driverId || null, route: d.route, date } });
    await audit(actor, "trip.transport.add", "Trip", trip.id, { assignmentId: a.id });
    revalidatePath(`/admin/trips/${trip.id}`);
    return ok("Transport assigned.");
  });
}

export async function removeTripItem(_p: ActionResult | null, form: FormData): Promise<ActionResult> {
  return guarded("trips.removeItem", async () => {
    const actor = await requireStaffAction("trips", "manage");
    const kind = String(form.get("kind") ?? "");
    const id = String(form.get("id") ?? "");
    let tripId: string | undefined;
    if (kind === "reservation") {
      const r = await prisma.hotelReservation.findUnique({ where: { id } });
      if (!r) return fail("Not found.");
      tripId = r.tripId;
      await prisma.hotelReservation.delete({ where: { id } });
    } else if (kind === "transport") {
      const t = await prisma.transportAssignment.findUnique({ where: { id } });
      if (!t) return fail("Not found.");
      tripId = t.tripId;
      await prisma.transportAssignment.delete({ where: { id } });
    } else return fail("Unknown item.");
    await audit(actor, `trip.${kind}.remove`, "Trip", tripId, { id });
    revalidatePath(`/admin/trips/${tripId}`);
    return ok("Removed.");
  });
}
