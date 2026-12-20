import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireStaffPage } from "@/lib/admin-guard";
import { Card, Empty, PageHeader, Pagination, fmtDate, inr, parsePage } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Invoices" };
const PAGE_SIZE = 25;

export default async function InvoicesPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  await requireStaffPage("payments", "view");
  const page = parsePage((await searchParams).page);
  const [rows, total] = await Promise.all([
    prisma.invoice.findMany({ orderBy: { issuedAt: "desc" }, skip: (page - 1) * PAGE_SIZE, take: PAGE_SIZE, include: { booking: { select: { number: true, customer: { select: { name: true } } } } } }),
    prisma.invoice.count(),
  ]);
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Invoices" description="Generated from confirmed bookings on the booking page." />
      {rows.length === 0 ? <Empty>No invoices yet.</Empty> : (
        <Card className="overflow-x-auto p-0">
          <table className="w-full min-w-[600px] text-left text-sm">
            <thead><tr className="border-b border-charcoal/10 text-xs uppercase tracking-wide text-charcoal/70"><th className="px-4 py-3">Invoice</th><th className="px-4 py-3">Booking</th><th className="px-4 py-3">Customer</th><th className="px-4 py-3">Issued</th><th className="px-4 py-3">Total</th></tr></thead>
            <tbody>{rows.map((i) => (
              <tr key={i.id} className="border-b border-charcoal/5">
                <td className="px-4 py-3"><Link href={`/admin/invoices/${i.id}`} className="font-medium text-forest hover:underline">{i.number}</Link></td>
                <td className="px-4 py-3">{i.booking.number}</td><td className="px-4 py-3">{i.booking.customer.name}</td>
                <td className="px-4 py-3 text-charcoal/70">{fmtDate(i.issuedAt)}</td><td className="px-4 py-3">{inr(i.total)}</td>
              </tr>))}</tbody>
          </table>
        </Card>
      )}
      <Pagination page={page} pageSize={PAGE_SIZE} total={total} params={{}} />
    </div>
  );
}
