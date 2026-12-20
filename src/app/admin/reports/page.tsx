import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { requireStaffPage } from "@/lib/admin-guard";
import { getCatalog } from "@/lib/catalog";
import { financialSnapshot, monthlySeries } from "@/lib/reports";
import { Card, ExportLink, PageHeader, inr } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Reports" };

export default async function ReportsPage() {
  const { getPackageBySlug } = await getCatalog();
  await requireStaffPage("reports", "view");
  const [fin, series, byStatus, byPackage, leads, won] = await Promise.all([
    financialSnapshot(),
    monthlySeries(12),
    prisma.booking.groupBy({ by: ["status"], where: { deletedAt: null }, _count: { _all: true } }),
    prisma.booking.groupBy({ by: ["packageSlug"], where: { deletedAt: null, status: { not: "cancelled" } }, _count: { _all: true }, _sum: { totalInr: true }, orderBy: { _count: { packageSlug: "desc" } }, take: 8 }),
    prisma.enquiry.count(),
    prisma.enquiry.count({ where: { status: "won" } }),
  ]);
  const maxRev = Math.max(1, ...series.map((s) => s.revenue));
  const destinations = new Map<string, number>();
  for (const p of byPackage) {
    const d = getPackageBySlug(p.packageSlug)?.destinationName ?? "Other";
    destinations.set(d, (destinations.get(d) ?? 0) + p._count._all);
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Reports" description="Calculated live from bookings, payments and expenses." actions={<div className="flex gap-2"><ExportLink type="bookings" label="Bookings CSV" /><ExportLink type="payments" label="Payments CSV" /></div>} />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[["Net revenue", inr(fin.revenue)], ["Refunded", inr(fin.refunded)], ["Expenses", inr(fin.expenses)], ["Net profit", inr(fin.netProfit)], ["Pending payments", inr(fin.pendingPayments)], ["Paid to vendors", inr(fin.vendorPaid)], ["Lead → won", leads ? `${Math.round((won / leads) * 100)}%` : "0%"]].map(([l, v]) => (
          <div key={l} className="rounded-sm border border-charcoal/10 bg-white p-4"><div className="text-xs uppercase tracking-wide text-charcoal/50">{l}</div><div className="mt-1 font-display text-2xl font-semibold text-forest">{v}</div></div>
        ))}
      </div>
      <Card title="Last 12 months">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-left text-sm">
            <thead><tr className="border-b border-charcoal/10 text-xs uppercase text-charcoal/50"><th className="py-2">Month</th><th>Bookings</th><th>Revenue</th><th></th><th>Expenses</th><th>Profit</th></tr></thead>
            <tbody>{series.map((s) => (
              <tr key={s.month} className="border-b border-charcoal/5">
                <td className="py-2">{s.month}</td><td>{s.bookings}</td><td>{inr(s.revenue)}</td>
                <td className="w-40"><div className="h-2 rounded-sm bg-forest" style={{ width: `${Math.max(0, (s.revenue / maxRev) * 100)}%` }} /></td>
                <td>{inr(s.expenses)}</td><td className={s.profit < 0 ? "text-red-600" : ""}>{inr(s.profit)}</td>
              </tr>))}</tbody>
          </table>
        </div>
      </Card>
      <div className="grid gap-6 lg:grid-cols-3">
        <Card title="Bookings by status"><ul className="text-sm">{byStatus.map((s) => <li key={s.status} className="flex justify-between py-1 capitalize"><span>{s.status}</span><strong>{s._count._all}</strong></li>)}{byStatus.length === 0 && <li className="text-charcoal/50">No bookings yet.</li>}</ul></Card>
        <Card title="Popular packages"><ul className="text-sm">{byPackage.map((p) => <li key={p.packageSlug} className="flex justify-between gap-3 py-1"><span className="truncate">{getPackageBySlug(p.packageSlug)?.title ?? p.packageSlug}</span><strong>{p._count._all}</strong></li>)}{byPackage.length === 0 && <li className="text-charcoal/50">No data.</li>}</ul></Card>
        <Card title="Popular destinations"><ul className="text-sm">{[...destinations].sort((a, b) => b[1] - a[1]).map(([d, n]) => <li key={d} className="flex justify-between py-1"><span>{d}</span><strong>{n}</strong></li>)}{destinations.size === 0 && <li className="text-charcoal/50">No data.</li>}</ul></Card>
      </div>
    </div>
  );
}
