// Pure business rules (no I/O) so they can be unit-tested and shared by server actions.

export const ADVANCE_PERCENT = 25;
/** GST on travel packages; tax-inclusive booking totals are split on invoices. */
export const INVOICE_TAX_PERCENT = Number(process.env.INVOICE_TAX_PERCENT ?? 5);
const MS_DAY = 24 * 60 * 60 * 1000;

export function formatNumber(prefix: string, year: number, seq: number): string {
  return `${prefix}-${year}-${String(seq).padStart(4, "0")}`;
}

export interface LineItem {
  description: string;
  qty: number;
  unitPriceInr: number;
}

export function computeQuote(items: LineItem[], discountInr: number, taxPercent: number) {
  const subtotal = items.reduce((sum, i) => sum + i.qty * i.unitPriceInr, 0);
  if (discountInr < 0 || discountInr > subtotal) throw new Error("Discount must be between 0 and the subtotal.");
  const taxable = subtotal - discountInr;
  const tax = Math.round((taxable * taxPercent) / 100);
  return { subtotal, taxable, tax, total: taxable + tax };
}

export function bookingPrice(unitPriceInr: number, adults: number, children: number): number {
  return unitPriceInr * adults + Math.round(unitPriceInr * 0.5) * children;
}

export function advanceRequired(totalInr: number): number {
  return Math.ceil((totalInr * ADVANCE_PERCENT) / 100);
}

export type PaymentState = "unpaid" | "partial" | "paid";

export function paymentSummary(totalInr: number, verifiedPaid: number, refundedOut: number) {
  const net = verifiedPaid - refundedOut;
  const due = Math.max(0, totalInr - net);
  const state: PaymentState = net <= 0 ? "unpaid" : due === 0 ? "paid" : "partial";
  return { net, due, state };
}

export type BookingStatusName = "pending" | "confirmed" | "cancelled" | "completed";

const TRANSITIONS: Record<BookingStatusName, BookingStatusName[]> = {
  pending: ["confirmed", "cancelled"],
  confirmed: ["completed", "cancelled"],
  cancelled: [],
  completed: [],
};

export function canTransition(from: BookingStatusName, to: BookingStatusName): boolean {
  return TRANSITIONS[from].includes(to);
}

/** Refund share per the published cancellation policy (30+ days full, 15–29 half, else none). */
export function refundPercentByPolicy(daysBeforeDeparture: number): number {
  if (daysBeforeDeparture >= 30) return 100;
  if (daysBeforeDeparture >= 15) return 50;
  return 0;
}

export function daysUntil(date: Date, now = new Date()): number {
  const a = Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
  const b = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  return Math.round((a - b) / MS_DAY);
}

export function maxRefundable(paymentAmount: number, activeRefunds: number): number {
  return Math.max(0, paymentAmount - activeRefunds);
}

/** Booking totals are tax-inclusive; split into subtotal + tax for the invoice. */
export function invoiceBreakdown(totalInr: number, taxPercent: number) {
  const subtotal = Math.round(totalInr / (1 + taxPercent / 100));
  return { subtotal, tax: totalInr - subtotal, total: totalInr };
}
