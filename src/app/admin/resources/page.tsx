import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { requireStaffPage } from "@/lib/admin-guard";
import { can } from "@/lib/permissions";
import ActionForm from "@/components/admin/ActionForm";
import { Badge, Card, PageHeader, inputCls, labelCls } from "@/components/admin/ui";
import { createResource, toggleResource } from "./actions";

export const metadata: Metadata = { title: "Hotels, vehicles & drivers" };

function Toggle({ kind, id, active }: { kind: string; id: string; active: boolean }) {
  return (
    <ActionForm action={toggleResource} submitLabel={active ? "Deactivate" : "Activate"} buttonClassName="text-xs font-medium text-forest hover:underline">
      <input type="hidden" name="kind" value={kind} /><input type="hidden" name="id" value={id} />
    </ActionForm>
  );
}

export default async function ResourcesPage() {
  const staff = await requireStaffPage("resources", "view");
  const canManage = can(staff.role, "resources", "manage");
  const [hotels, vehicles, drivers] = await Promise.all([
    prisma.hotel.findMany({ orderBy: { name: "asc" }, take: 500 }),
    prisma.vehicle.findMany({ orderBy: { registration: "asc" }, take: 500 }),
    prisma.driver.findMany({ orderBy: { name: "asc" }, take: 500 }),
  ]);

  return (
    <div className="flex flex-col gap-8">
      <PageHeader title="Hotels, vehicles & drivers" description="Master lists used when planning trips. Assign them from a trip page." />

      <Card title={`Hotels (${hotels.length})`}>
        {canManage && (
          <ActionForm action={createResource} submitLabel="Add hotel" className="mb-4 grid gap-3 sm:grid-cols-5">
            <input type="hidden" name="kind" value="hotel" />
            <label className={labelCls}>Name<input name="name" required className={inputCls} /></label>
            <label className={labelCls}>City<input name="city" required className={inputCls} /></label>
            <label className={labelCls}>Country<input name="country" className={inputCls} /></label>
            <label className={labelCls}>Phone<input name="phone" className={inputCls} /></label>
            <label className={labelCls}>Email<input name="email" type="email" className={inputCls} /></label>
          </ActionForm>
        )}
        <ul className="divide-y divide-charcoal/5 text-sm">
          {hotels.map((h) => <li key={h.id} className="flex items-center justify-between py-2"><span><strong>{h.name}</strong> <span className="text-charcoal/70">· {[h.city, h.country, h.phone].filter(Boolean).join(" · ")}</span></span><span className="flex items-center gap-3"><Badge value={h.active ? "confirmed" : "cancelled"} />{canManage && <Toggle kind="hotel" id={h.id} active={h.active} />}</span></li>)}
          {hotels.length === 0 && <li className="py-2 text-charcoal/70">None yet.</li>}
        </ul>
      </Card>

      <Card title={`Vehicles (${vehicles.length})`}>
        {canManage && (
          <ActionForm action={createResource} submitLabel="Add vehicle" className="mb-4 grid gap-3 sm:grid-cols-3">
            <input type="hidden" name="kind" value="vehicle" />
            <label className={labelCls}>Registration<input name="registration" required className={inputCls} /></label>
            <label className={labelCls}>Type<input name="type" required placeholder="Innova, Tempo traveller…" className={inputCls} /></label>
            <label className={labelCls}>Seats<input name="capacity" type="number" min={1} required className={inputCls} /></label>
          </ActionForm>
        )}
        <ul className="divide-y divide-charcoal/5 text-sm">
          {vehicles.map((v) => <li key={v.id} className="flex items-center justify-between py-2"><span><strong>{v.registration}</strong> <span className="text-charcoal/70">· {v.type} · {v.capacity} seats</span></span><span className="flex items-center gap-3"><Badge value={v.active ? "confirmed" : "cancelled"} />{canManage && <Toggle kind="vehicle" id={v.id} active={v.active} />}</span></li>)}
          {vehicles.length === 0 && <li className="py-2 text-charcoal/70">None yet.</li>}
        </ul>
      </Card>

      <Card title={`Drivers (${drivers.length})`}>
        {canManage && (
          <ActionForm action={createResource} submitLabel="Add driver" className="mb-4 grid gap-3 sm:grid-cols-3">
            <input type="hidden" name="kind" value="driver" />
            <label className={labelCls}>Name<input name="name" required className={inputCls} /></label>
            <label className={labelCls}>Phone<input name="phone" required className={inputCls} /></label>
            <label className={labelCls}>Licence no.<input name="licenseNumber" autoComplete="off" className={inputCls} /></label>
          </ActionForm>
        )}
        <ul className="divide-y divide-charcoal/5 text-sm">
          {drivers.map((d) => <li key={d.id} className="flex items-center justify-between py-2"><span><strong>{d.name}</strong> <span className="text-charcoal/70">· {d.phone}</span></span><span className="flex items-center gap-3"><Badge value={d.active ? "confirmed" : "cancelled"} />{canManage && <Toggle kind="driver" id={d.id} active={d.active} />}</span></li>)}
          {drivers.length === 0 && <li className="py-2 text-charcoal/70">None yet.</li>}
        </ul>
      </Card>
    </div>
  );
}
