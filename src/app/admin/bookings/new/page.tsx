import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { requireStaffPage } from "@/lib/admin-guard";
import { getCatalog } from "@/lib/catalog";
import { toIsoDate } from "@/lib/departures";
import ActionForm from "@/components/admin/ActionForm";
import { Card, PageHeader, fmtDate, inputCls, labelCls } from "@/components/admin/ui";
import { createBooking } from "../actions";

export const metadata: Metadata = { title: "New booking" };

export default async function NewBookingPage({ searchParams }: { searchParams: Promise<{ quotation?: string; customer?: string; package?: string }> }) {
  const { getPackageBySlug, packages } = await getCatalog();
  await requireStaffPage("bookings", "manage");
  const sp = await searchParams;
  const quote = sp.quotation ? await prisma.quotation.findFirst({ where: { id: sp.quotation, deletedAt: null, status: "accepted" } }) : null;
  const customerId = quote?.customerId ?? sp.customer;
  const slug = quote?.packageSlug ?? sp.package;
  const pkg = slug ? getPackageBySlug(slug) : undefined;

  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  const [customers, departures] = await Promise.all([
    prisma.customer.findMany({ where: { deletedAt: null }, orderBy: { name: "asc" }, select: { id: true, name: true, email: true }, take: 500 }),
    prisma.departure.findMany({ where: { date: { gte: today } }, orderBy: [{ packageSlug: "asc" }, { date: "asc" }], take: 1000 }),
  ]);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="New booking" description={quote ? `From quotation ${quote.number}: the quoted total is used.` : "Total is calculated from the package or departure price."} />
      <Card>
        <ActionForm action={createBooking} submitLabel="Create booking" className="flex flex-col gap-5">
          {quote && <input type="hidden" name="quotationId" value={quote.id} />}
          <div className="grid gap-4 sm:grid-cols-2">
            <label className={labelCls}>Customer
              <select name="customerId" required defaultValue={customerId ?? ""} className={inputCls}>
                <option value="" disabled>Select…</option>
                {customers.map((c) => <option key={c.id} value={c.id}>{c.name}{c.email ? ` (${c.email})` : ""}</option>)}
              </select>
            </label>
            <label className={labelCls}>Package
              <select name="packageSlug" required defaultValue={pkg?.slug ?? ""} className={inputCls}>
                <option value="" disabled>Select…</option>
                {packages.map((p) => <option key={p.slug} value={p.slug}>{p.title}</option>)}
              </select>
            </label>
            <label className={labelCls}>Departure (managed dates)
              <select name="departureId" defaultValue="" className={inputCls}>
                <option value="">— none, use a custom date —</option>
                {departures.map((d) => (
                  <option key={d.id} value={d.id}>
                    {getPackageBySlug(d.packageSlug)?.title ?? d.packageSlug} · {fmtDate(d.date)}{d.seats ? ` · ${d.seats} seats` : ""}
                  </option>
                ))}
              </select>
            </label>
            <label className={labelCls}>Custom travel date
              <input name="travelDate" type="date" min={toIsoDate(today)} className={inputCls} />
            </label>
            <label className={labelCls}>Adults<input name="adults" type="number" min={1} defaultValue={2} required className={inputCls} /></label>
            <label className={labelCls}>Children<input name="children" type="number" min={0} defaultValue={0} className={inputCls} /></label>
          </div>
          <label className={`${labelCls} max-w-xs`}>Coupon code (optional)<input name="couponCode" className={`${inputCls} uppercase`} autoComplete="off" /></label>
          <p className="text-xs text-charcoal/70">A departure takes priority over a custom date. The package must match the departure you pick.</p>
        </ActionForm>
      </Card>
    </div>
  );
}
