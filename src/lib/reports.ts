import { prisma } from "@/lib/prisma";

export function monthKey(d: Date): string {
  return d.toISOString().slice(0, 7);
}

/** Last `n` month keys (YYYY-MM), oldest first, ending at the month of `now`. */
export function lastMonths(n: number, now = new Date()): string[] {
  const out: string[] = [];
  for (let i = n - 1; i >= 0; i--) out.push(monthKey(new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1))));
  return out;
}

/** Sum `amount` of rows into the given month buckets; rows outside the buckets are ignored. */
export function sumByMonth(rows: { date: Date; amount: number }[], months: string[]): number[] {
  const idx = new Map(months.map((m, i) => [m, i]));
  const out = months.map(() => 0);
  for (const r of rows) {
    const i = idx.get(monthKey(r.date));
    if (i !== undefined) out[i] += r.amount;
  }
  return out;
}

export async function financialSnapshot() {
  const [paid, refunded, expenses, vendorPaid, activeBookings, activePaid] = await Promise.all([
    prisma.payment.aggregate({ _sum: { amountInr: true }, where: { status: "verified" } }),
    prisma.refund.aggregate({ _sum: { amountInr: true }, where: { status: "processed" } }),
    prisma.expense.aggregate({ _sum: { amountInr: true }, where: { deletedAt: null } }),
    prisma.vendorPayment.aggregate({ _sum: { amountInr: true } }),
    prisma.booking.aggregate({ _sum: { totalInr: true }, where: { deletedAt: null, status: { in: ["pending", "confirmed"] } } }),
    prisma.payment.aggregate({ _sum: { amountInr: true }, where: { status: "verified", booking: { deletedAt: null, status: { in: ["pending", "confirmed"] } } } }),
  ]);
  const revenue = (paid._sum.amountInr ?? 0) - (refunded._sum.amountInr ?? 0);
  const totalExpenses = expenses._sum.amountInr ?? 0;
  return {
    revenue,
    refunded: refunded._sum.amountInr ?? 0,
    expenses: totalExpenses,
    vendorPaid: vendorPaid._sum.amountInr ?? 0,
    // Profit is on an expense basis; vendor payments settle expenses already recorded.
    netProfit: revenue - totalExpenses,
    pendingPayments: Math.max(0, (activeBookings._sum.totalInr ?? 0) - (activePaid._sum.amountInr ?? 0)),
  };
}

export async function monthlySeries(monthsBack = 12) {
  const months = lastMonths(monthsBack);
  const since = new Date(`${months[0]}-01T00:00:00Z`);
  const [payments, refunds, expenses, bookings] = await Promise.all([
    prisma.payment.findMany({ where: { status: "verified", createdAt: { gte: since } }, select: { createdAt: true, amountInr: true } }),
    prisma.refund.findMany({ where: { status: "processed", updatedAt: { gte: since } }, select: { updatedAt: true, amountInr: true } }),
    prisma.expense.findMany({ where: { deletedAt: null, date: { gte: since } }, select: { date: true, amountInr: true } }),
    prisma.booking.findMany({ where: { deletedAt: null, createdAt: { gte: since } }, select: { createdAt: true } }),
  ]);
  const rev = sumByMonth(payments.map((p) => ({ date: p.createdAt, amount: p.amountInr })), months);
  const ref = sumByMonth(refunds.map((r) => ({ date: r.updatedAt, amount: r.amountInr })), months);
  const exp = sumByMonth(expenses.map((e) => ({ date: e.date, amount: e.amountInr })), months);
  const bk = sumByMonth(bookings.map((b) => ({ date: b.createdAt, amount: 1 })), months);
  return months.map((m, i) => ({ month: m, revenue: rev[i] - ref[i], expenses: exp[i], profit: rev[i] - ref[i] - exp[i], bookings: bk[i] }));
}
