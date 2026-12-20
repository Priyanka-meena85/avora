import type { Metadata } from "next";
import { getPortal } from "@/lib/customer-portal";
import { computeQuote, type LineItem } from "@/lib/business";
import { prisma } from "@/lib/prisma";
import ActionForm from "@/components/admin/ActionForm";
import { Badge, Card, Empty, fmtDate, inr } from "@/components/admin/ui";
import { respondToQuotation } from "../actions";

export const metadata: Metadata = { title: "Quotations" };

export default async function MyQuotations() {
  const portal = await getPortal();
  if (portal.status !== "ok") return null;
  // Drafts are internal: customers only see quotes that were actually sent to them.
  const quotes = await prisma.quotation.findMany({ where: { customerId: portal.customer.id, deletedAt: null, status: { not: "draft" } }, orderBy: { createdAt: "desc" }, take: 50 });
  if (quotes.length === 0) return <Empty>No quotations yet. Send us a request and our designers will prepare one.</Empty>;
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);

  return (
    <div className="flex flex-col gap-4">
      {quotes.map((q) => {
        const items = q.items as unknown as LineItem[];
        const t = computeQuote(items, q.discountInr, q.taxPercent);
        const expired = q.validUntil < today;
        return (
          <Card key={q.id}>
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div><h2 className="font-semibold text-forest">{q.title}</h2><p className="text-sm text-charcoal/60">{q.number} · valid until {fmtDate(q.validUntil)}</p></div>
              <Badge value={q.status === "sent" && expired ? "expired" : q.status} />
            </div>
            <table className="mt-3 w-full text-left text-sm"><tbody>{items.map((i, n) => <tr key={n} className="border-b border-charcoal/5"><td className="py-1.5">{i.description} × {i.qty}</td><td className="text-right">{inr(i.qty * i.unitPriceInr)}</td></tr>)}</tbody></table>
            <p className="mt-3 text-right text-sm text-charcoal/60">{q.discountInr > 0 && `Discount −${inr(q.discountInr)} · `}Tax {inr(t.tax)}</p>
            <p className="text-right font-semibold">Total {inr(q.totalInr)}</p>
            {q.notes && <p className="mt-2 text-sm text-charcoal/60">{q.notes}</p>}
            {q.status === "sent" && !expired && (
              <div className="mt-4 flex gap-3 border-t border-charcoal/10 pt-4">
                {([["accepted", "Accept quotation"], ["rejected", "Decline"]] as const).map(([to, label]) => (
                  <ActionForm key={to} action={respondToQuotation} submitLabel={label} confirm={to === "accepted" ? "Accept this quotation?" : "Decline this quotation?"} buttonClassName={to === "accepted" ? undefined : "rounded-sm border border-charcoal/20 px-4 py-2 text-sm text-charcoal/70 hover:bg-white"}>
                    <input type="hidden" name="id" value={q.id} /><input type="hidden" name="to" value={to} />
                  </ActionForm>
                ))}
              </div>
            )}
          </Card>
        );
      })}
    </div>
  );
}
