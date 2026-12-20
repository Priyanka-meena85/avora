import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireStaffPage } from "@/lib/admin-guard";
import { can } from "@/lib/permissions";
import { getCatalog } from "@/lib/catalog";
import ActionForm from "@/components/admin/ActionForm";
import { Badge, Card, PageHeader, btnGhostCls, fmtDate, inputCls, labelCls } from "@/components/admin/ui";
import { addReservation, advanceTrip, assignTransport, removeTripItem, saveTrip, type TripDay } from "../actions";

export const metadata: Metadata = { title: "Trip" };

export default async function TripPage({ params }: { params: Promise<{ id: string }> }) {
  const { getPackageBySlug } = await getCatalog();
  const staff = await requireStaffPage("trips", "view");
  const canManage = can(staff.role, "trips", "manage");
  const { id } = await params;
  const trip = await prisma.trip.findUnique({ where: { id }, include: { booking: { include: { customer: true, passengers: true } }, hotelReservations: { include: { hotel: true }, orderBy: { checkIn: "asc" } }, transport: { include: { vehicle: true, driver: true }, orderBy: { date: "asc" } } } });
  if (!trip) notFound();
  const coordinators = await prisma.user.findMany({ where: { isAdmin: true, role: { in: ["tour_manager", "super_admin"] } }, select: { id: true, name: true } });
  const [hotels, vehicles, drivers] = canManage
    ? await Promise.all([prisma.hotel.findMany({ where: { active: true }, orderBy: { name: "asc" } }), prisma.vehicle.findMany({ where: { active: true }, orderBy: { registration: "asc" } }), prisma.driver.findMany({ where: { active: true }, orderBy: { name: "asc" } })])
    : [[], [], []];
  const tripStart = trip.startDate.toISOString().slice(0, 10);
  const tripEnd = trip.endDate.toISOString().slice(0, 10);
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
        days.map((d, i) => <Card key={i} title={`Day ${i + 1}: ${d.title}`}><p className="text-sm text-charcoal/70">{d.details || "—"}</p><p className="mt-1 text-xs text-charcoal/70">Hotel: {d.hotel || "—"} · Transport: {d.transport || "—"}</p></Card>)
      )}
      <Card title="Hotels">
        <ul className="divide-y divide-charcoal/5 text-sm">
          {trip.hotelReservations.map((r) => (
            <li key={r.id} className="flex items-center justify-between py-2">
              <span><strong>{r.hotel.name}</strong>, {r.hotel.city} <span className="text-charcoal/70">· {fmtDate(r.checkIn)} → {fmtDate(r.checkOut)} · {r.rooms} room(s){r.notes ? ` · ${r.notes}` : ""}</span></span>
              {canManage && <ActionForm action={removeTripItem} submitLabel="Remove" confirm="Remove this reservation?" buttonClassName="text-xs font-medium text-red-600 hover:underline"><input type="hidden" name="kind" value="reservation" /><input type="hidden" name="id" value={r.id} /></ActionForm>}
            </li>
          ))}
          {trip.hotelReservations.length === 0 && <li className="py-2 text-charcoal/70">No hotels reserved.</li>}
        </ul>
        {canManage && (
          <ActionForm action={addReservation} submitLabel="Reserve hotel" className="mt-4 grid gap-3 sm:grid-cols-5">
            <input type="hidden" name="tripId" value={trip.id} />
            <label className={labelCls}>Hotel<select name="hotelId" required className={inputCls}><option value="">Select…</option>{hotels.map((h) => <option key={h.id} value={h.id}>{h.name} ({h.city})</option>)}</select></label>
            <label className={labelCls}>Check-in<input name="checkIn" type="date" min={tripStart} defaultValue={tripStart} required className={inputCls} /></label>
            <label className={labelCls}>Check-out<input name="checkOut" type="date" required className={inputCls} /></label>
            <label className={labelCls}>Rooms<input name="rooms" type="number" min={1} defaultValue={1} className={inputCls} /></label>
            <label className={labelCls}>Notes<input name="notes" className={inputCls} /></label>
          </ActionForm>
        )}
      </Card>

      <Card title="Transport">
        <ul className="divide-y divide-charcoal/5 text-sm">
          {trip.transport.map((t) => (
            <li key={t.id} className="flex items-center justify-between py-2">
              <span>{fmtDate(t.date)} · <strong>{t.vehicle.registration}</strong> ({t.vehicle.type}){t.driver ? ` · ${t.driver.name} ${t.driver.phone}` : ""} <span className="text-charcoal/70">· {t.route}</span></span>
              {canManage && <ActionForm action={removeTripItem} submitLabel="Remove" confirm="Remove this assignment?" buttonClassName="text-xs font-medium text-red-600 hover:underline"><input type="hidden" name="kind" value="transport" /><input type="hidden" name="id" value={t.id} /></ActionForm>}
            </li>
          ))}
          {trip.transport.length === 0 && <li className="py-2 text-charcoal/70">No transport assigned.</li>}
        </ul>
        {canManage && (
          <ActionForm action={assignTransport} submitLabel="Assign transport" className="mt-4 grid gap-3 sm:grid-cols-5">
            <input type="hidden" name="tripId" value={trip.id} />
            <label className={labelCls}>Vehicle<select name="vehicleId" required className={inputCls}><option value="">Select…</option>{vehicles.map((v) => <option key={v.id} value={v.id}>{v.registration} ({v.type})</option>)}</select></label>
            <label className={labelCls}>Driver<select name="driverId" className={inputCls}><option value="">—</option>{drivers.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</select></label>
            <label className={labelCls}>Date<input name="date" type="date" min={tripStart} max={tripEnd} defaultValue={tripStart} required className={inputCls} /></label>
            <label className={`${labelCls} sm:col-span-2`}>Route<input name="route" required placeholder="Airport → Hotel" className={inputCls} /></label>
          </ActionForm>
        )}
      </Card>

      {canManage && next && (
        <ActionForm action={advanceTrip} submitLabel={next} buttonClassName={btnGhostCls} confirm={`${next}?`}>
          <input type="hidden" name="id" value={trip.id} />
        </ActionForm>
      )}
    </div>
  );
}
