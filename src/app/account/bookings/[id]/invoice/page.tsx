import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getPortal } from "@/lib/customer-portal";
import { bookingPaymentSummary } from "@/lib/payments";
import { prisma } from "@/lib/prisma";
import InvoiceView from "@/components/InvoiceView";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = { title: "Invoice" };

export default async function MyInvoice({ params }: { params: Promise<{ id: string }> }) {
  const portal = await getPortal();
  if (portal.status !== "ok") return null;
  const { id } = await params;
  const booking = await prisma.booking.findFirst({ where: { id, customerId: portal.customer.id, deletedAt: null }, include: { invoices: true, customer: true } });
  const invoice = booking?.invoices[0];
  if (!booking || !invoice) notFound();
  const sum = await bookingPaymentSummary(booking.id, invoice.total);
  const settings = await getSettings();
  return (
    <InvoiceView
      invoice={{ number: invoice.number, issuedAt: invoice.issuedAt, bookingNumber: booking.number, customer: booking.customer, items: invoice.items as unknown as { description: string; amountInr: number }[], subtotal: invoice.subtotal, taxPercent: invoice.taxPercent, tax: invoice.tax, total: invoice.total, paid: sum.net, due: sum.due, company: { address: settings.company_address, gstin: settings.company_gstin } }}
    />
  );
}
