import { prisma } from "@/lib/prisma";
import { paymentSummary } from "@/lib/business";

/** Verified paid and processed refunds for a booking, summarised against its total. */
export async function bookingPaymentSummary(bookingId: string, totalInr: number) {
  const [paid, refunded] = await Promise.all([
    prisma.payment.aggregate({ _sum: { amountInr: true }, where: { bookingId, status: "verified" } }),
    prisma.refund.aggregate({ _sum: { amountInr: true }, where: { bookingId, status: "processed" } }),
  ]);
  return { paid: paid._sum.amountInr ?? 0, refunded: refunded._sum.amountInr ?? 0, ...paymentSummary(totalInr, paid._sum.amountInr ?? 0, refunded._sum.amountInr ?? 0) };
}

export function isUniqueViolation(error: unknown): boolean {
  return typeof error === "object" && error !== null && (error as { code?: string }).code === "P2002";
}
