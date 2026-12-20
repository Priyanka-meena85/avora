import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireStaffPage } from "@/lib/admin-guard";
import { bookingPaymentSummary } from "@/lib/payments";
import InvoiceView from "@/components/InvoiceView";

export const metadata: Metadata = { title: "Invoice" };

export default async function InvoicePage({ params }: { params: Promise<{ id: string }> }) {
  await requireStaffPage("payments", "view");
  const { id } = await params;
  const invoice = await prisma.invoice.findUnique({ where: { id }, include: { booking: { include: { customer: true } } } });
  if (!invoice) notFound();
  const sum = await bookingPaymentSummary(invoice.bookingId, invoice.total);
  return (
    <InvoiceView
      invoice={{ number: invoice.number, issuedAt: invoice.issuedAt, bookingNumber: invoice.booking.number, customer: invoice.booking.customer, items: invoice.items as unknown as { description: string; amountInr: number }[], subtotal: invoice.subtotal, taxPercent: invoice.taxPercent, tax: invoice.tax, total: invoice.total, paid: sum.net, due: sum.due }}
    />
  );
}
