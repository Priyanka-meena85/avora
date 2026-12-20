import { NextResponse } from "next/server";
import { sameOrigin } from "@/lib/csrf";
import { z } from "zod";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { afterPaymentVerified } from "@/lib/payments";
import { prisma } from "@/lib/prisma";
import { verifyPaymentSignature } from "@/lib/razorpay";

const schema = z.object({
  razorpay_order_id: z.string().min(1).max(100),
  razorpay_payment_id: z.string().min(1).max(100),
  razorpay_signature: z.string().min(1).max(200),
});

/**
 * Confirms a checkout payment. The browser's "success" is never trusted: the
 * HMAC signature is checked server-side with the secret key before anything is marked paid.
 */
export async function POST(request: Request) {
  if (!sameOrigin(request)) return NextResponse.json({ ok: false, success: false, message: "Forbidden." }, { status: 403 });
  const secret = process.env.RAZORPAY_KEY_SECRET;
  if (!secret) return NextResponse.json({ success: false, message: "Razorpay is not configured." }, { status: 503 });
  if (!(await checkRateLimit(`pay-verify:${getClientIp(request)}`, 30, 10 * 60 * 1000))) {
    return NextResponse.json({ success: false, message: "Too many requests." }, { status: 429 });
  }
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ success: false, message: "Invalid input." }, { status: 400 });
  const { razorpay_order_id: orderId, razorpay_payment_id: paymentId, razorpay_signature: signature } = parsed.data;

  const pay = await prisma.payment.findUnique({ where: { razorpayOrderId: orderId } });
  if (!pay) return NextResponse.json({ success: false, message: "Unknown order." }, { status: 404 });
  if (!verifyPaymentSignature(orderId, paymentId, signature, secret)) {
    return NextResponse.json({ success: false, message: "Signature verification failed." }, { status: 400 });
  }
  if (pay.status === "verified") return NextResponse.json({ success: true, message: "Already verified." });

  // Only a still-pending payment can become verified (idempotent, race-safe).
  const res = await prisma.payment.updateMany({ where: { id: pay.id, status: "pending" }, data: { status: "verified", razorpayPaymentId: paymentId } });
  if (res.count > 0) await afterPaymentVerified(pay.id);
  return NextResponse.json({ success: true, message: "Payment verified." });
}
