import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireStaffPage } from "@/lib/admin-guard";
import { can } from "@/lib/permissions";
import ActionForm from "@/components/admin/ActionForm";
import { Badge, Card, Empty, PageHeader, Pagination, btnGhostCls, fmtDate, inputCls, labelCls, parsePage } from "@/components/admin/ui";
import { createVisa } from "./actions";

export const metadata: Metadata = { title: "Visa applications" };
const PAGE_SIZE = 25;
const STATUSES = ["documents_pending", "submitted", "approved", "rejected"] as const;

export default async function VisaPage({ searchParams }: { searchParams: Promise<{ status?: string; page?: string }> }) {
  const staff = await requireStaffPage("visa", "view");
  const sp = await searchParams;
  const status = STATUSES.find((s) => s === sp.status);
  const page = parsePage(sp.page);
  const where = status ? { status } : {};
  const [rows, total, customers] = await Promise.all([
    prisma.visaApplication.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * PAGE_SIZE, take: PAGE_SIZE, include: { customer: { select: { name: true } }, _count: { select: { documents: true } } } }),
    prisma.visaApplication.count({ where }),
    can(staff.role, "visa", "manage") ? prisma.customer.findMany({ where: { deletedAt: null }, orderBy: { name: "asc" }, select: { id: true, name: true }, take: 500 }) : [],
  ]);
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Visa applications" description="Track visas and keep customer documents securely. Files are private and every download is logged." />
      {can(staff.role, "visa", "manage") && (
        <details className="rounded-sm border border-charcoal/10 bg-white p-5">
          <summary className="cursor-pointer text-sm font-semibold text-forest">+ New application</summary>
          <ActionForm action={createVisa} submitLabel="Create application" className="mt-4 grid gap-3 sm:grid-cols-4">
            <label className={labelCls}>Customer<select name="customerId" required className={inputCls}><option value="">Select…</option>{customers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
            <label className={labelCls}>Country<input name="country" required className={inputCls} /></label>
            <label className={labelCls}>Booking no. (optional)<input name="bookingNumber" className={inputCls} /></label>
            <label className={labelCls}>Notes<input name="notes" className={inputCls} /></label>
          </ActionForm>
        </details>
      )}
      <form className="flex gap-2">
        <select name="status" defaultValue={status ?? ""} className={`${inputCls} max-w-52`}><option value="">All statuses</option>{STATUSES.map((s) => <option key={s} value={s}>{s.replace("_", " ")}</option>)}</select>
        <button className={btnGhostCls}>Filter</button>
      </form>
      {rows.length === 0 ? <Empty>No applications.</Empty> : (
        <Card className="overflow-x-auto p-0">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead><tr className="border-b border-charcoal/10 text-xs uppercase tracking-wide text-charcoal/70"><th className="px-4 py-3">Customer</th><th className="px-4 py-3">Country</th><th className="px-4 py-3">Documents</th><th className="px-4 py-3">Expiry</th><th className="px-4 py-3">Status</th></tr></thead>
            <tbody>{rows.map((v) => (
              <tr key={v.id} className="border-b border-charcoal/5">
                <td className="px-4 py-3"><Link href={`/admin/visa/${v.id}`} className="font-medium text-forest hover:underline">{v.customer.name}</Link></td>
                <td className="px-4 py-3">{v.country}</td><td className="px-4 py-3">{v._count.documents}</td>
                <td className="px-4 py-3 text-charcoal/70">{v.expiryDate ? fmtDate(v.expiryDate) : "—"}</td>
                <td className="px-4 py-3"><Badge value={v.status === "documents_pending" ? "pending" : v.status} /></td>
              </tr>))}</tbody>
          </table>
        </Card>
      )}
      <Pagination page={page} pageSize={PAGE_SIZE} total={total} params={{ status }} />
    </div>
  );
}
