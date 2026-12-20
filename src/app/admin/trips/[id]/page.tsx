import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireStaffPage } from "@/lib/admin-guard";
import { can } from "@/lib/permissions";
import { getPackageBySlug } from "@/lib/demo-data";
import ActionForm from "@/components/admin/ActionForm";
import { Badge, Card, PageHeader, btnGhostCls, fmtDate, inputCls, labelCls } from "@/components/admin/ui";
import { advanceTrip, saveTrip, type TripDay } from "../actions";

export const metadata: Metadata = { title: "Trip" };

export default async function TripPage({ params }: { params: Promise<{ id: string }> }) {
  const staff = await requireStaffPage("trips", "view");
  const canManage = can(staff.role, "trips", "manage");
  const { id } = await params;
  const trip = await prisma.trip.findUnique({ where: { id }, include: { booking: { include: { customer: true, passengers: true } } } });
  if (!trip) notFound();
  const coordinators = await prisma.user.findMany({ where: { isAdmin: true, role: { in: ["tour_manager", "super_admin"] } }, select: { id: true, name: true } });
  const days = trip.days as unknown as TripDay[];
  const next = trip.status === "upcoming" ? "Start trip" : trip.status === "ongoing" ? "Mark completed" : null;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={`Trip · ${trip.booking.number}`} description={`${getPackageBySlug(trip.booking.packageSlug)?.title ?? trip.booking.packageSlug} · ${fmtDate(trip.startDate)} – ${fmtDate(trip.endDate)}`} actions={<Badge value={trip.status} />} />
      <Card>
        <p className="text-sm text-charcoal/70">
          Customer <Link href={`/admin/customers/${trip.booking.customerId}`} className="font-medium text-forest hover:underline">{trip.booking.customer.name}</Link> · {trip.booking.passengers.length} passenger(s) on file ·{" "}
          <Link href={`/admin/bookings/${trip.bookingId}`} className="font-medium text-forest hover:underline">booking</Link>
        </p>
      </Card>
      {canManage ? (
        <ActionForm action={saveTrip} submitLabel="Save itinerary" className="flex flex-col gap-4">
          <input type="hidden" name="id" value={trip.id} />
          <Card title="Coordinator & notes">
            <div className="grid gap-3 sm:grid-cols-2">
              <label className={labelCls}>Coordinator
                <select name="coordinatorId" defaultValue={trip.coordinatorId ?? ""} className={inputCls}><option value="">Unassigned</option>{coordinators.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
              </label>
              <label className={labelCls}>Notes<input name="notes" defaultValue={trip.notes ?? ""} className={inputCls} /></label>
            </div>
          </Card>
          {days.map((d, i) => (
            <Card key={i} title={`Day ${i + 1}`}>
              <div className="grid gap-3 sm:grid-cols-3">
                <label className={labelCls}>Title<input name={`title_${i}`} defaultValue={d.title} className={inputCls} /></label>
                <label className={labelCls}>Hotel<input name={`hotel_${i}`} defaultValue={d.hotel} className={inputCls} /></label>
                <label className={labelCls}>Transport<input name={`transport_${i}`} defaultValue={d.transport} className={inputCls} /></label>
                <label className={`${labelCls} sm:col-span-3`}>Activities & details<textarea name={`details_${i}`} defaultValue={d.details} rows={2} className={inputCls} /></label>
              </div>
            </Card>
          ))}
        </ActionForm>
      ) : (
        days.map((d, i) => <Card key={i} title={`Day ${i + 1}: ${d.title}`}><p className="text-sm text-charcoal/70">{d.details || "—"}</p><p className="mt-1 text-xs text-charcoal/50">Hotel: {d.hotel || "—"} · Transport: {d.transport || "—"}</p></Card>)
      )}
      {canManage && next && (
        <ActionForm action={advanceTrip} submitLabel={next} buttonClassName={btnGhostCls} confirm={`${next}?`}>
          <input type="hidden" name="id" value={trip.id} />
        </ActionForm>
      )}
    </div>
  );
}
