import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireStaffPage } from "@/lib/admin-guard";
import { siteConfig } from "@/config/site";
import PrintButton from "@/components/admin/PrintButton";
import { fmtDate, inr } from "@/components/admin/ui";
import { bookingPaymentSummary } from "@/lib/payments";

export const metadata: Metadata = { title: "Invoice" };

export default async function InvoicePage({ params }: { params: Promise<{ id: string }> }) {
  await requireStaffPage("payments", "view");
  const { id } = await params;
  const invoice = await prisma.invoice.findUnique({ where: { id }, include: { booking: { include: { customer: true } } } });
  if (!invoice) notFound();
  const items = invoice.items as unknown as { description: string; amountInr: number }[];
  const sum = await bookingPaymentSummary(invoice.bookingId, invoice.total);
  const c = invoice.booking.customer;

  return (
    <article className="mx-auto max-w-3xl rounded-sm border border-charcoal/10 bg-white p-8 print:border-0 print:p-0">
      <div className="mb-6 flex items-start justify-between">
        <div>
          <h1 className="font-display text-3xl font-medium text-forest">{siteConfig.name}</h1>
          <p className="text-sm text-charcoal/60">Tax invoice</p>
        </div>
        <div className="text-right text-sm">
          <p className="font-semibold">{invoice.number}</p>
          <p className="text-charcoal/60">Issued {fmtDate(invoice.issuedAt)}</p>
          <p className="text-charcoal/60">Booking {invoice.booking.number}</p>
        </div>
      </div>
      <div className="mb-6 text-sm">
        <p className="text-xs uppercase tracking-wide text-charcoal/50">Billed to</p>
        <p className="font-medium">{c.name}</p>
        <p className="text-charcoal/60">{[c.email, c.phone, c.address].filter(Boolean).join(" · ")}</p>
      </div>
      <table className="w-full text-left text-sm">
        <thead><tr className="border-b border-charcoal/20 text-xs uppercase text-charcoal/50"><th className="py-2">Description</th><th className="text-right">Amount</th></tr></thead>
        <tbody>{items.map((i, n) => <tr key={n} className="border-b border-charcoal/10"><td className="py-2">{i.description}</td><td className="text-right">{inr(i.amountInr)}</td></tr>)}</tbody>
      </table>
      <dl className="mt-4 ml-auto grid max-w-xs grid-cols-2 gap-1 text-sm">
        <dt>Subtotal</dt><dd className="text-right">{inr(invoice.subtotal)}</dd>
        <dt>GST ({invoice.taxPercent}%)</dt><dd className="text-right">{inr(invoice.tax)}</dd>
        <dt className="font-semibold">Total</dt><dd className="text-right font-semibold">{inr(invoice.total)}</dd>
        <dt>Paid</dt><dd className="text-right">{inr(sum.net)}</dd>
        <dt className="font-semibold">Balance due</dt><dd className="text-right font-semibold">{inr(sum.due)}</dd>
      </dl>
      <div className="mt-8"><PrintButton /></div>
    </article>
  );
}
