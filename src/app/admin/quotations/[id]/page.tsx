import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireStaffPage } from "@/lib/admin-guard";
import { can } from "@/lib/permissions";
import { computeQuote, type LineItem } from "@/lib/business";
import ActionForm from "@/components/admin/ActionForm";
import { Badge, Card, PageHeader, btnGhostCls, fmtDate, inr } from "@/components/admin/ui";
import { setQuotationStatus } from "../actions";

export const metadata: Metadata = { title: "Quotation" };

export default async function QuotationPage({ params }: { params: Promise<{ id: string }> }) {
  const staff = await requireStaffPage("quotations", "view");
  const canManage = can(staff.role, "quotations", "manage");
  const { id } = await params;
  const q = await prisma.quotation.findFirst({ where: { id, deletedAt: null }, include: { customer: true, bookings: { select: { id: true, number: true } } } });
  if (!q) notFound();
  const items = q.items as unknown as LineItem[];
  const totals = computeQuote(items, q.discountInr, q.taxPercent);
  const next = q.status === "draft" ? [["sent", "Send to customer"]] : q.status === "sent" ? [["accepted", "Mark accepted"], ["rejected", "Mark rejected"], ["expired", "Mark expired"]] : [];

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={q.number} description={q.title} actions={<Badge value={q.status} />} />
      <Card>
        <p className="text-sm text-charcoal/70">
          For <Link href={`/admin/customers/${q.customer.id}`} className="font-medium text-forest hover:underline">{q.customer.name}</Link> · valid until {fmtDate(q.validUntil)}
        </p>
        <table className="mt-4 w-full text-left text-sm">
          <thead><tr className="border-b border-charcoal/10 text-xs uppercase text-charcoal/70"><th className="py-2">Item</th><th>Qty</th><th>Unit</th><th className="text-right">Amount</th></tr></thead>
          <tbody>{items.map((i, n) => (
            <tr key={n} className="border-b border-charcoal/5"><td className="py-2">{i.description}</td><td>{i.qty}</td><td>{inr(i.unitPriceInr)}</td><td className="text-right">{inr(i.qty * i.unitPriceInr)}</td></tr>
          ))}</tbody>
        </table>
        <dl className="mt-4 ml-auto grid max-w-xs grid-cols-2 gap-1 text-sm">
          <dt>Subtotal</dt><dd className="text-right">{inr(totals.subtotal)}</dd>
          <dt>Discount</dt><dd className="text-right">−{inr(q.discountInr)}</dd>
          <dt>Tax ({q.taxPercent}%)</dt><dd className="text-right">{inr(totals.tax)}</dd>
          <dt className="font-semibold">Total</dt><dd className="text-right font-semibold">{inr(q.totalInr)}</dd>
        </dl>
        {q.notes && <p className="mt-4 text-sm text-charcoal/70">{q.notes}</p>}
      </Card>
      {canManage && (
        <div className="flex flex-wrap items-start gap-3">
          {next.map(([to, label]) => (
            <ActionForm key={to} action={setQuotationStatus} submitLabel={label} buttonClassName={btnGhostCls}>
              <input type="hidden" name="id" value={q.id} />
              <input type="hidden" name="to" value={to} />
            </ActionForm>
          ))}
          {q.status === "accepted" && q.bookings.length === 0 && can(staff.role, "bookings", "manage") && (
            <Link href={`/admin/bookings/new?quotation=${q.id}`} className={btnGhostCls}>Create booking from this quote</Link>
          )}
          {q.bookings.map((b) => (
            <Link key={b.id} href={`/admin/bookings/${b.id}`} className="text-sm font-medium text-forest hover:underline">Booking {b.number} →</Link>
          ))}
        </div>
      )}
    </div>
  );
}
