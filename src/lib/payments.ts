import { onBookingConfirmed } from "@/lib/booking-create";
import { prisma } from "@/lib/prisma";
import { advanceRequired, paymentSummary } from "@/lib/business";
import { audit } from "@/lib/audit";
import { sendEmail } from "@/lib/email";
import { createRazorpayOrder } from "@/lib/razorpay";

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

export type OrderResult =
  | { ok: true; orderId: string; amountInr: number; keyId: string }
  | { ok: false; status: number; message: string };

/**
 * Create a Razorpay order + a pending Payment row. Shared by the staff and customer endpoints.
 * Ownership/permission checks are the caller's job; this enforces the money rules.
 */
export async function startRazorpayPayment(
  bookingId: string,
  amountInr: number,
  actor: { id: string; email: string },
  ownerCustomerId?: string,
): Promise<OrderResult> {
  const booking = await prisma.booking.findFirst({
    where: { id: bookingId, deletedAt: null, ...(ownerCustomerId ? { customerId: ownerCustomerId } : {}) },
  });
  // Same response for "missing" and "not yours" so ids can't be probed.
  if (!booking || booking.status === "cancelled") return { ok: false, status: 404, message: "Booking not payable." };
  const { due } = await bookingPaymentSummary(booking.id, booking.totalInr);
  if (due <= 0) return { ok: false, status: 400, message: "Nothing is due on this booking." };
  if (amountInr > due) return { ok: false, status: 400, message: "Amount exceeds balance due." };

  const order = await createRazorpayOrder(amountInr, booking.number);
  const pay = await prisma.payment.create({
    data: { bookingId, amountInr, method: "razorpay", status: "pending", razorpayOrderId: order.id, idempotencyKey: `rzp:${order.id}`, createdById: actor.id },
  });
  await audit(actor, "payment.order", "Payment", pay.id, { orderId: order.id, amountInr });
  return { ok: true, orderId: order.id, amountInr, keyId: process.env.RAZORPAY_KEY_ID ?? "" };
}

/**
 * Run after a gateway payment becomes verified: auto-confirm a pending booking once the
 * advance is covered, and email a receipt. Safe to call more than once.
 */
export async function afterPaymentVerified(paymentId: string): Promise<void> {
  try {
    const pay = await prisma.payment.findUnique({ where: { id: paymentId }, include: { booking: { include: { customer: true } } } });
    if (!pay || pay.status !== "verified") return;
    const b = pay.booking;
    const sum = await bookingPaymentSummary(b.id, b.totalInr);
    if (b.status === "pending" && sum.net >= advanceRequired(b.totalInr)) {
      const res = await prisma.booking.updateMany({ where: { id: b.id, status: "pending" }, data: { status: "confirmed" } });
      if (res.count > 0) {
        await audit({ id: null, email: "system" }, "booking.auto_confirm", "Booking", b.id, { number: b.number });
        await onBookingConfirmed(prisma, b.id).catch((e) => console.error("[referral] reward failed:", e));
      }
    }
    if (b.customer.email) {
      await sendEmail({
        to: b.customer.email,
        subject: `Payment received for ${b.number}`,
        html: `<p>Hello ${b.customer.name.replace(/[<>&"]/g, "")},</p><p>We received your payment of INR ${pay.amountInr.toLocaleString("en-IN")} for booking <strong>${b.number}</strong>. Balance due: INR ${sum.due.toLocaleString("en-IN")}.</p>`,
      });
    }
  } catch (error) {
    console.error("[payments] afterPaymentVerified failed:", error);
  }
}
