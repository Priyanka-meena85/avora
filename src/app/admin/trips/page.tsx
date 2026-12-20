import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireStaffPage } from "@/lib/admin-guard";
import { getCatalog } from "@/lib/catalog";
import { Badge, Card, Empty, PageHeader, Pagination, btnGhostCls, fmtDate, inputCls, parsePage } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Trips" };
const PAGE_SIZE = 25;
const STATUSES = ["upcoming", "ongoing", "completed"] as const;

export default async function TripsPage({ searchParams }: { searchParams: Promise<{ status?: string; page?: string }> }) {
  const { getPackageBySlug } = await getCatalog();
  await requireStaffPage("trips", "view");
  const sp = await searchParams;
  const status = STATUSES.find((s) => s === sp.status);
  const page = parsePage(sp.page);
  const where = status ? { status } : {};
  const [rows, total] = await Promise.all([
    prisma.trip.findMany({ where, orderBy: { startDate: "asc" }, skip: (page - 1) * PAGE_SIZE, take: PAGE_SIZE, include: { booking: { select: { number: true, packageSlug: true, customer: { select: { name: true } } } } } }),
    prisma.trip.count({ where }),
  ]);
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Trips" description="Created from confirmed bookings. Plan itineraries and assign coordinators." />
      <form className="flex gap-2">
        <select name="status" defaultValue={status ?? ""} className={`${inputCls} max-w-40`}><option value="">All</option>{STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}</select>
        <button className={btnGhostCls}>Filter</button>
      </form>
      {rows.length === 0 ? <Empty>No trips yet. Open a confirmed booking and choose “Create trip”.</Empty> : (
        <Card className="overflow-x-auto p-0">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead><tr className="border-b border-charcoal/10 text-xs uppercase tracking-wide text-charcoal/50"><th className="px-4 py-3">Booking</th><th className="px-4 py-3">Customer</th><th className="px-4 py-3">Package</th><th className="px-4 py-3">Dates</th><th className="px-4 py-3">Status</th></tr></thead>
            <tbody>{rows.map((t) => (
              <tr key={t.id} className="border-b border-charcoal/5">
                <td className="px-4 py-3"><Link href={`/admin/trips/${t.id}`} className="font-medium text-forest hover:underline">{t.booking.number}</Link></td>
                <td className="px-4 py-3">{t.booking.customer.name}</td>
                <td className="px-4 py-3 text-charcoal/70">{getPackageBySlug(t.booking.packageSlug)?.title ?? t.booking.packageSlug}</td>
                <td className="px-4 py-3 text-charcoal/60">{fmtDate(t.startDate)} – {fmtDate(t.endDate)}</td>
                <td className="px-4 py-3"><Badge value={t.status} /></td>
              </tr>))}</tbody>
          </table>
        </Card>
      )}
      <Pagination page={page} pageSize={PAGE_SIZE} total={total} params={{ status }} />
    </div>
  );
}
