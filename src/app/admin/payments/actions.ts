"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getStaff, requireStaffAction } from "@/lib/admin-guard";
import { audit } from "@/lib/audit";
import { fail, guarded, ok, userError, type ActionResult } from "@/lib/action-result";
import { INVOICE_TAX_PERCENT, invoiceBreakdown, maxRefundable } from "@/lib/business";
import { getCatalog } from "@/lib/catalog";
import { nextNumber } from "@/lib/numbering";
import { bookingPaymentSummary, isUniqueViolation } from "@/lib/payments";
import { prisma } from "@/lib/prisma";
import { razorpayConfigured, refundRazorpayPayment } from "@/lib/razorpay";
import type { Prisma } from "@/generated/prisma/client";

const paymentSchema = z.object({
  bookingId: z.string().min(1),
  amountInr: z.coerce.number().int("Amount must be whole rupees.").min(1, "Enter an amount.").max(100_000_000),
  method: z.enum(["cash", "bank_transfer", "upi", "card"]),
  reference: z.string().trim().max(100).optional(),
  idempotencyKey: z.string().min(8).max(100),
});

/** Manual payment entry (cash, transfer, UPI, card machine). Gateway payments arrive via /api/v1/payments. */
export async function recordPayment(_p: ActionResult | null, form: FormData): Promise<ActionResult> {
  return guarded("payments.record", async () => {
    const actor = await requireStaffAction("payments", "manage");
    const parsed = paymentSchema.safeParse(Object.fromEntries(form));
    if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Invalid input.");
    const d = parsed.data;

    const booking = await prisma.booking.findFirst({ where: { id: d.bookingId, deletedAt: null } });
    if (!booking) return fail("Booking not found.");
    if (booking.status === "cancelled") return fail("Can't take payment on a cancelled booking.");
    const { due } = await bookingPaymentSummary(booking.id, booking.totalInr);
    if (d.amountInr > due) return fail(`Amount exceeds the balance due (${due.toLocaleString("en-IN")}).`);

    try {
      const pay = await prisma.payment.create({
        data: { bookingId: booking.id, amountInr: d.amountInr, method: d.method, reference: d.reference || null, status: "verified", idempotencyKey: d.idempotencyKey, createdById: actor.id },
      });
      await audit(actor, "payment.record", "Payment", pay.id, { booking: booking.number, amount: d.amountInr, method: d.method });
    } catch (e) {
      if (isUniqueViolation(e)) return ok("That payment was already recorded.");
      throw e;
    }
    revalidatePath(`/admin/bookings/${booking.id}`);
    revalidatePath("/admin/payments");
    return ok("Payment recorded.");
  });
}

const refundRequestSchema = z.object({
  paymentId: z.string().min(1),
  amountInr: z.coerce.number().int().min(1, "Enter an amount."),
  reason: z.string().trim().min(3, "Give a reason.").max(500),
});

export async function requestRefund(_p: ActionResult | null, form: FormData): Promise<ActionResult> {
  return guarded("refunds.request", async () => {
    const actor = (await getStaff("payments", "manage")) ?? (await requireStaffAction("bookings", "manage"));
    const parsed = refundRequestSchema.safeParse(Object.fromEntries(form));
    if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Invalid input.");
    const d = parsed.data;

    const refund = await prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM "Payment" WHERE id = ${d.paymentId} FOR UPDATE`;
      const pay = await tx.payment.findUnique({ where: { id: d.paymentId } });
      if (!pay || pay.status !== "verified") userError("Only verified payments can be refunded.");
      const active = await tx.refund.aggregate({ _sum: { amountInr: true }, where: { paymentId: pay.id, status: { in: ["requested", "approved", "processed"] } } });
      const max = maxRefundable(pay.amountInr, active._sum.amountInr ?? 0);
      if (d.amountInr > max) userError(`You can refund at most ${max.toLocaleString("en-IN")} on this payment.`);
      return tx.refund.create({ data: { paymentId: pay.id, bookingId: pay.bookingId, amountInr: d.amountInr, reason: d.reason, requestedBy: actor.id } });
    });
    await audit(actor, "refund.request", "Refund", refund.id, { amount: d.amountInr });
    revalidatePath(`/admin/bookings/${refund.bookingId}`);
    revalidatePath("/admin/payments");
    return ok("Refund requested.");
  });
}

const FLOW: Record<string, string[]> = { requested: ["approved", "rejected"], approved: ["processed"] };

export async function decideRefund(_p: ActionResult | null, form: FormData): Promise<ActionResult> {
  return guarded("refunds.decide", async () => {
    const actor = await requireStaffAction("payments", "manage");
    const id = String(form.get("id") ?? "");
    const to = String(form.get("to") ?? "");
    const refund = await prisma.refund.findUnique({ where: { id }, include: { payment: true } });
    if (!refund) return fail("Refund not found.");
    if (!FLOW[refund.status]?.includes(to)) return fail(`A ${refund.status} refund can't be marked ${to}.`);
    if (to === "approved" && refund.requestedBy === actor.id && actor.role !== "super_admin") {
      return fail("Another person must approve a refund you requested.");
    }

    let note = "";
    if (to === "processed") {
      if (refund.payment.method === "razorpay" && refund.payment.razorpayPaymentId) {
        if (!razorpayConfigured()) return fail("Razorpay isn't configured, so this refund can't be sent to the gateway.");
        await refundRazorpayPayment(refund.payment.razorpayPaymentId, refund.amountInr);
        note = " Refund sent to Razorpay.";
      } else {
        note = " Mark as processed once the money is returned manually.";
      }
    }
    // Guard against a concurrent decision: only update if the status is still what we read.
    const res = await prisma.refund.updateMany({ where: { id, status: refund.status }, data: { status: to as "approved" | "rejected" | "processed", decidedBy: actor.id } });
    if (res.count === 0) return fail("This refund was just updated by someone else. Refresh and retry.");
    await audit(actor, `refund.${to}`, "Refund", id, { amount: refund.amountInr });
    revalidatePath(`/admin/bookings/${refund.bookingId}`);
    revalidatePath("/admin/payments");
    return ok(`Refund ${to}.${note}`);
  });
}

export async function generateInvoice(_p: ActionResult | null, form: FormData): Promise<ActionResult> {
  const { getPackageBySlug } = await getCatalog();
  return guarded("invoices.generate", async () => {
    const actor = await requireStaffAction("payments", "manage");
    const bookingId = String(form.get("bookingId") ?? "");
    const booking = await prisma.booking.findFirst({ where: { id: bookingId, deletedAt: null }, include: { customer: true } });
    if (!booking) return fail("Booking not found.");
    if (booking.status === "pending" || booking.status === "cancelled") return fail("Invoices are issued for confirmed or completed bookings.");
    const existing = await prisma.invoice.findFirst({ where: { bookingId } });
    if (existing) return ok("An invoice already exists.", `/admin/invoices/${existing.id}`);

    const b = invoiceBreakdown(booking.totalInr, INVOICE_TAX_PERCENT);
    const pkg = getPackageBySlug(booking.packageSlug);
    const items = [{ description: `${pkg?.title ?? booking.packageSlug} – ${booking.adults} adult(s)${booking.children ? `, ${booking.children} child(ren)` : ""}`, amountInr: b.subtotal }];
    const invoice = await prisma.$transaction(async (tx) =>
      tx.invoice.create({
        data: { number: await nextNumber("INV", tx), bookingId, items: items as unknown as Prisma.InputJsonValue, subtotal: b.subtotal, taxPercent: INVOICE_TAX_PERCENT, tax: b.tax, total: b.total, createdBy: actor.id },
      }),
    );
    await audit(actor, "invoice.generate", "Invoice", invoice.id, { number: invoice.number });
    revalidatePath(`/admin/bookings/${bookingId}`);
    return ok(`Invoice ${invoice.number} generated.`, `/admin/invoices/${invoice.id}`);
  });
}
