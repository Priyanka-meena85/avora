import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireStaffPage } from "@/lib/admin-guard";
import { can } from "@/lib/permissions";
import ActionForm from "@/components/admin/ActionForm";
import { Badge, Card, ExportLink, Empty, PageHeader, Pagination, btnGhostCls, fmtDateTime, inr, inputCls, parsePage } from "@/components/admin/ui";
import { decideRefund } from "./actions";

export const metadata: Metadata = { title: "Payments & refunds" };
const PAGE_SIZE = 25;
const STATUSES = ["pending", "verified", "failed"] as const;

export default async function PaymentsPage({ searchParams }: { searchParams: Promise<{ status?: string; page?: string }> }) {
  const staff = await requireStaffPage("payments", "view");
  const canManage = can(staff.role, "payments", "manage");
  const sp = await searchParams;
  const status = STATUSES.find((s) => s === sp.status);
  const page = parsePage(sp.page);
  const where = status ? { status } : {};

  const [payments, total, openRefunds, collected] = await Promise.all([
    prisma.payment.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * PAGE_SIZE, take: PAGE_SIZE, include: { booking: { select: { id: true, number: true, customer: { select: { name: true } } } } } }),
    prisma.payment.count({ where }),
    prisma.refund.findMany({ where: { status: { in: ["requested", "approved"] } }, orderBy: { createdAt: "asc" }, include: { booking: { select: { id: true, number: true } } } }),
    prisma.payment.aggregate({ _sum: { amountInr: true }, where: { status: "verified" } }),
  ]);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Payments & refunds" description={`Verified collections to date: ${inr(collected._sum.amountInr ?? 0)}. Payments can't be edited; use refunds to correct.`} />

      <Card title={`Refund queue (${openRefunds.length})`}>
        {openRefunds.length === 0 && <p className="text-sm text-charcoal/70">Nothing waiting.</p>}
        <ul className="divide-y divide-charcoal/5 text-sm">
          {openRefunds.map((r) => (
            <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
              <span><Link href={`/admin/bookings/${r.booking.id}`} className="font-medium text-forest hover:underline">{r.booking.number}</Link> · <strong>{inr(r.amountInr)}</strong> <span className="text-charcoal/70">· {r.reason}</span></span>
              <span className="flex items-center gap-2">
                <Badge value={r.status} />
                {canManage && (r.status === "requested" ? [["approved", "Approve"], ["rejected", "Reject"]] : [["processed", "Mark processed"]]).map(([to, label]) => (
                  <ActionForm key={to} action={decideRefund} submitLabel={label} buttonClassName="text-xs font-medium text-forest hover:underline">
                    <input type="hidden" name="id" value={r.id} /><input type="hidden" name="to" value={to} />
                  </ActionForm>
                ))}
              </span>
            </li>
          ))}
        </ul>
      </Card>

      <form className="flex gap-2">
        <select name="status" defaultValue={status ?? ""} className={`${inputCls} max-w-40`}>
          <option value="">All statuses</option>
          {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <button className={btnGhostCls}>Filter</button>
        <ExportLink type="payments" label="Export CSV" />
      </form>
      {payments.length === 0 ? <Empty>No payments recorded.</Empty> : (
        <Card className="overflow-x-auto p-0">
          <table className="w-full min-w-[700px] text-left text-sm">
            <thead><tr className="border-b border-charcoal/10 text-xs uppercase tracking-wide text-charcoal/70">
              <th className="px-4 py-3">When</th><th className="px-4 py-3">Booking</th><th className="px-4 py-3">Customer</th><th className="px-4 py-3">Method</th><th className="px-4 py-3">Amount</th><th className="px-4 py-3">Status</th>
            </tr></thead>
            <tbody>{payments.map((p) => (
              <tr key={p.id} className="border-b border-charcoal/5">
                <td className="px-4 py-3 text-charcoal/70">{fmtDateTime(p.createdAt)}</td>
                <td className="px-4 py-3"><Link href={`/admin/bookings/${p.booking.id}`} className="font-medium text-forest hover:underline">{p.booking.number}</Link></td>
                <td className="px-4 py-3">{p.booking.customer.name}</td>
                <td className="px-4 py-3 capitalize">{p.method.replace("_", " ")}</td>
                <td className="px-4 py-3">{inr(p.amountInr)}</td>
                <td className="px-4 py-3"><Badge value={p.status} /></td>
              </tr>))}</tbody>
          </table>
        </Card>
      )}
      <Pagination page={page} pageSize={PAGE_SIZE} total={total} params={{ status }} />
    </div>
  );
}
