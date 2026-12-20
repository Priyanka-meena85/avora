import { siteConfig } from "@/config/site";
import PrintButton from "@/components/admin/PrintButton";
import { fmtDate, inr } from "@/components/admin/ui";

export interface InvoiceData {
  number: string;
  issuedAt: Date;
  bookingNumber: string;
  customer: { name: string; email: string | null; phone: string | null; address: string | null };
  items: { description: string; amountInr: number }[];
  subtotal: number;
  taxPercent: number;
  tax: number;
  total: number;
  paid: number;
  due: number;
  company?: { address: string; gstin: string };
}

export default function InvoiceView({ invoice: i }: { invoice: InvoiceData }) {
  return (
    <article className="mx-auto max-w-3xl rounded-sm border border-charcoal/10 bg-white p-8 print:border-0 print:p-0">
      <div className="mb-6 flex items-start justify-between">
        <div>
          <h1 className="font-display text-3xl font-medium text-forest">{siteConfig.name}</h1>
          <p className="text-sm text-charcoal/70">Tax invoice</p>
          {i.company?.address && <p className="mt-1 text-xs text-charcoal/70">{i.company.address}</p>}
          {i.company?.gstin && <p className="text-xs text-charcoal/70">GSTIN: {i.company.gstin}</p>}
        </div>
        <div className="text-right text-sm">
          <p className="font-semibold">{i.number}</p>
          <p className="text-charcoal/70">Issued {fmtDate(i.issuedAt)}</p>
          <p className="text-charcoal/70">Booking {i.bookingNumber}</p>
        </div>
      </div>
      <div className="mb-6 text-sm">
        <p className="text-xs uppercase tracking-wide text-charcoal/70">Billed to</p>
        <p className="font-medium">{i.customer.name}</p>
        <p className="text-charcoal/70">{[i.customer.email, i.customer.phone, i.customer.address].filter(Boolean).join(" · ")}</p>
      </div>
      <table className="w-full text-left text-sm">
        <thead><tr className="border-b border-charcoal/20 text-xs uppercase text-charcoal/70"><th className="py-2">Description</th><th className="text-right">Amount</th></tr></thead>
        <tbody>{i.items.map((it, n) => <tr key={n} className="border-b border-charcoal/10"><td className="py-2">{it.description}</td><td className="text-right">{inr(it.amountInr)}</td></tr>)}</tbody>
      </table>
      <dl className="mt-4 ml-auto grid max-w-xs grid-cols-2 gap-1 text-sm">
        <dt>Subtotal</dt><dd className="text-right">{inr(i.subtotal)}</dd>
        <dt>GST ({i.taxPercent}%)</dt><dd className="text-right">{inr(i.tax)}</dd>
        <dt className="font-semibold">Total</dt><dd className="text-right font-semibold">{inr(i.total)}</dd>
        <dt>Paid</dt><dd className="text-right">{inr(i.paid)}</dd>
        <dt className="font-semibold">Balance due</dt><dd className="text-right font-semibold">{inr(i.due)}</dd>
      </dl>
      <div className="mt-8"><PrintButton /></div>
    </article>
  );
}
