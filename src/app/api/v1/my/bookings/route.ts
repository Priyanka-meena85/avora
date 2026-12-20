import { NextResponse } from "next/server";
import { sameOrigin } from "@/lib/csrf";
import { z } from "zod";
import { audit } from "@/lib/audit";
import { createBookingRecord } from "@/lib/booking-create";
import { getCatalog } from "@/lib/catalog";
import { getPortal } from "@/lib/customer-portal";
import { checkRateLimit } from "@/lib/rate-limit";
import { prisma } from "@/lib/prisma";

const schema = z.object({
  packageSlug: z.string().min(1),
  departureId: z.string().optional(),
  travelDate: z.string().optional(),
  adults: z.coerce.number().int().min(1, "At least one adult.").max(20),
  children: z.coerce.number().int().min(0).max(20),
  couponCode: z.string().trim().toUpperCase().max(20).optional(),
  referralCode: z.string().trim().toUpperCase().max(20).optional(),
});

/** A signed-in, email-verified customer books a package online; payment happens on the booking page. */
export async function POST(request: Request) {
  if (!sameOrigin(request)) return NextResponse.json({ ok: false, success: false, message: "Forbidden." }, { status: 403 });
  const portal = await getPortal();
  if (portal.status === "anon") return NextResponse.json({ ok: false, error: "Please sign in to book.", signIn: true }, { status: 401 });
  if (portal.status === "unverified") return NextResponse.json({ ok: false, error: "Please verify your email address before booking." }, { status: 403 });
  if (!(await checkRateLimit(`book:${portal.user.id}`, 10, 60 * 60 * 1000))) return NextResponse.json({ ok: false, error: "Too many booking attempts. Try again later." }, { status: 429 });

  const body = await request.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input." }, { status: 400 });
  const d = parsed.data;
  const pkg = (await getCatalog()).packages.find((p) => p.slug === d.packageSlug);
  if (!pkg) return NextResponse.json({ ok: false, error: "That package isn't available." }, { status: 404 });

  // Limit unpaid bookings so seats can't be hoarded.
  const pending = await prisma.booking.count({ where: { customerId: portal.customer.id, status: "pending", deletedAt: null } });
  if (pending >= 3) return NextResponse.json({ ok: false, error: "You have 3 unpaid bookings. Please pay or cancel one first." }, { status: 429 });

  try {
    const booking = await prisma.$transaction((tx) => createBookingRecord(tx, { ...d, basePriceInr: pkg.priceFromInr }, portal.customer.id, portal.user.id));
    await audit({ id: portal.user.id, email: portal.user.email }, "booking.create_online", "Booking", booking.id, { number: booking.number, total: booking.totalInr });
    return NextResponse.json({ ok: true, redirectTo: `/account/bookings/${booking.id}` }, { status: 201 });
  } catch (error) {
    if (error instanceof Error && error.message.startsWith("USER:")) return NextResponse.json({ ok: false, error: error.message.slice(5) }, { status: 400 });
    console.error("[bookings] online booking failed:", error);
    return NextResponse.json({ ok: false, error: "Something went wrong. Please try again." }, { status: 500 });
  }
}
