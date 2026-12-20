import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireStaffPage } from "@/lib/admin-guard";
import { can } from "@/lib/permissions";
import { Badge, Card, Empty, PageHeader, Pagination, btnCls, btnGhostCls, fmtDate, inr, inputCls, parsePage } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Quotations" };
const PAGE_SIZE = 20;
const STATUSES = ["draft", "sent", "accepted", "rejected", "expired"] as const;

export default async function QuotationsPage({ searchParams }: { searchParams: Promise<{ q?: string; status?: string; page?: string }> }) {
  const staff = await requireStaffPage("quotations", "view");
  const sp = await searchParams;
  const q = sp.q?.trim().slice(0, 100);
  const status = STATUSES.find((s) => s === sp.status);
  const page = parsePage(sp.page);
  const where = {
    deletedAt: null,
    ...(status ? { status } : {}),
    ...(q ? { OR: [{ number: { contains: q, mode: "insensitive" as const } }, { customer: { name: { contains: q, mode: "insensitive" as const } } }] } : {}),
  };
  const [rows, total] = await Promise.all([
    prisma.quotation.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * PAGE_SIZE, take: PAGE_SIZE, include: { customer: { select: { name: true } } } }),
    prisma.quotation.count({ where }),
  ]);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Quotations"
        description="Prepare, send and track quotes."
        actions={can(staff.role, "quotations", "manage") && <Link href="/admin/quotations/new" className={btnCls}>New quotation</Link>}
      />
      <form className="flex flex-wrap gap-2">
        <input name="q" defaultValue={q} placeholder="Search number or customer" className={`${inputCls} max-w-xs`} />
        <select name="status" defaultValue={status ?? ""} className={`${inputCls} max-w-40`}>
          <option value="">All statuses</option>
          {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <button className={btnGhostCls}>Filter</button>
      </form>
      {rows.length === 0 ? <Empty>No quotations found.</Empty> : (
        <Card className="overflow-x-auto p-0">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead><tr className="border-b border-charcoal/10 text-xs uppercase tracking-wide text-charcoal/70">
              <th className="px-4 py-3">Number</th><th className="px-4 py-3">Customer</th><th className="px-4 py-3">Total</th><th className="px-4 py-3">Valid until</th><th className="px-4 py-3">Status</th>
            </tr></thead>
            <tbody>{rows.map((r) => (
              <tr key={r.id} className="border-b border-charcoal/5">
                <td className="px-4 py-3"><Link href={`/admin/quotations/${r.id}`} className="font-medium text-forest hover:underline">{r.number}</Link></td>
                <td className="px-4 py-3">{r.customer.name}</td>
                <td className="px-4 py-3">{inr(r.totalInr)}</td>
                <td className="px-4 py-3 text-charcoal/70">{fmtDate(r.validUntil)}</td>
                <td className="px-4 py-3"><Badge value={r.status} /></td>
              </tr>))}</tbody>
          </table>
        </Card>
      )}
      <Pagination page={page} pageSize={PAGE_SIZE} total={total} params={{ q, status }} />
    </div>
  );
}
