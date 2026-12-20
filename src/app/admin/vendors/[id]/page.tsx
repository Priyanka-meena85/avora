import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireStaffPage } from "@/lib/admin-guard";
import { can } from "@/lib/permissions";
import ActionForm from "@/components/admin/ActionForm";
import { Card, PageHeader, btnGhostCls, fmtDate, inr, inputCls, labelCls } from "@/components/admin/ui";
import { recordVendorPayment, toggleVendor } from "../actions";

export const metadata: Metadata = { title: "Vendor" };

export default async function VendorPage({ params }: { params: Promise<{ id: string }> }) {
  const staff = await requireStaffPage("vendors", "view");
  const canManage = can(staff.role, "vendors", "manage");
  const { id } = await params;
  const v = await prisma.vendor.findFirst({ where: { id, deletedAt: null }, include: { payments: { orderBy: { paidOn: "desc" }, take: 50 } } });
  if (!v) notFound();
  const [paid, expenses] = await Promise.all([
    prisma.vendorPayment.aggregate({ _sum: { amountInr: true }, where: { vendorId: id } }),
    prisma.expense.aggregate({ _sum: { amountInr: true }, where: { vendorId: id, deletedAt: null } }),
  ]);
  const owed = (expenses._sum.amountInr ?? 0) - (paid._sum.amountInr ?? 0);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={v.name} description={[v.category, v.contactName, v.phone, v.email].filter(Boolean).join(" · ")} />
      <Card title="Settlement">
        <p className="text-sm">Expenses booked against this vendor: <strong>{inr(expenses._sum.amountInr ?? 0)}</strong></p>
        <p className="text-sm">Paid to vendor: <strong>{inr(paid._sum.amountInr ?? 0)}</strong></p>
        <p className="text-sm">Outstanding: <strong>{inr(Math.max(0, owed))}</strong>{owed < 0 && <span className="text-charcoal/50"> (paid {inr(-owed)} ahead)</span>}</p>
      </Card>
      {canManage && (
        <Card title="Record payment to vendor">
          <ActionForm action={recordVendorPayment} submitLabel="Record payment" className="grid gap-3 sm:grid-cols-4">
            <input type="hidden" name="vendorId" value={v.id} />
            <label className={labelCls}>Amount (₹)<input name="amountInr" type="number" min={1} required className={inputCls} /></label>
            <label className={labelCls}>Paid on<input name="paidOn" type="date" defaultValue={new Date().toISOString().slice(0, 10)} required className={inputCls} /></label>
            <label className={labelCls}>Booking no. (optional)<input name="bookingId" placeholder="TRV-2026-0001" className={inputCls} /></label>
            <label className={labelCls}>Reference<input name="reference" className={inputCls} /></label>
          </ActionForm>
        </Card>
      )}
      <Card title="Payment history">
        {v.payments.length === 0 && <p className="text-sm text-charcoal/50">No payments yet.</p>}
        <ul className="divide-y divide-charcoal/5 text-sm">{v.payments.map((p) => <li key={p.id} className="flex justify-between py-2"><span>{fmtDate(p.paidOn)}{p.reference ? ` · ${p.reference}` : ""}</span><strong>{inr(p.amountInr)}</strong></li>)}</ul>
      </Card>
      {canManage && (
        <ActionForm action={toggleVendor} submitLabel={v.active ? "Deactivate vendor" : "Activate vendor"} buttonClassName={btnGhostCls}>
          <input type="hidden" name="id" value={v.id} />
        </ActionForm>
      )}
    </div>
  );
}
