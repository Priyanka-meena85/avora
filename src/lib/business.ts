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

export interface CouponRule {
  percentOff: number | null;
  amountOff: number | null;
  expiresAt: Date | null;
  usageLimit: number | null;
  usedCount: number;
  active: boolean;
}

/** Discount (whole rupees) a coupon gives on `totalInr`, or an error message if it can't be used. */
export function couponDiscount(totalInr: number, c: CouponRule, today = new Date()): { ok: true; discount: number } | { ok: false; error: string } {
  if (!c.active) return { ok: false, error: "This coupon isn't active." };
  const t = Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate());
  if (c.expiresAt && c.expiresAt.getTime() < t) return { ok: false, error: "This coupon has expired." };
  if (c.usageLimit !== null && c.usedCount >= c.usageLimit) return { ok: false, error: "This coupon has been fully used." };
  const raw = c.percentOff ? Math.floor((totalInr * c.percentOff) / 100) : (c.amountOff ?? 0);
  const discount = Math.min(raw, Math.max(0, totalInr - 1)); // never make a booking free
  return discount > 0 ? { ok: true, discount } : { ok: false, error: "This coupon gives no discount here." };
}

/** True when [aStart, aEnd] and [bStart, bEnd] (inclusive calendar days) overlap. */
export function rangesOverlap(aStart: Date, aEnd: Date, bStart: Date, bEnd: Date): boolean {
  return aStart <= bEnd && bStart <= aEnd;
}

/** Working days (Mon–Sat) in a "YYYY-MM" month. */
export function workingDaysInMonth(month: string): number {
  const [y, m] = month.split("-").map(Number);
  const days = new Date(Date.UTC(y, m, 0)).getUTCDate();
  let n = 0;
  for (let d = 1; d <= days; d++) if (new Date(Date.UTC(y, m - 1, d)).getUTCDay() !== 0) n++;
  return n;
}

/** Pay for a month: unpaid deduction per absent day (leave days are paid). Whole rupees, never negative. */
export const PF_PERCENT = 12;

export function computeSalary(grossInr: number, month: string, absentDays: number, opts: { bonusInr?: number; pf?: boolean } = {}) {
  const workingDays = workingDaysInMonth(month);
  const absent = Math.max(0, Math.min(absentDays, workingDays));
  const deductionInr = Math.min(grossInr, Math.floor((grossInr / workingDays) * absent));
  const earned = grossInr - deductionInr;
  const pfInr = opts.pf ? Math.floor((earned * PF_PERCENT) / 100) : 0;
  const bonusInr = Math.max(0, opts.bonusInr ?? 0);
  return { workingDays, absentDays: absent, deductionInr, bonusInr, pfInr, netInr: earned + bonusInr - pfInr };
}
