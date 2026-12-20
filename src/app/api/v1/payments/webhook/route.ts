import { NextResponse } from "next/server";
import { afterPaymentVerified } from "@/lib/payments";
import { prisma } from "@/lib/prisma";
import { verifyWebhookSignature } from "@/lib/razorpay";

interface WebhookBody {
  event?: string;
  payload?: { payment?: { entity?: { id?: string; order_id?: string; amount?: number } } };
}

/** Razorpay server-to-server events. Authenticity comes from the signed raw body. */
export async function POST(request: Request) {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret) return NextResponse.json({ ok: false }, { status: 503 });

  const raw = await request.text();
  const signature = request.headers.get("x-razorpay-signature") ?? "";
  if (!verifyWebhookSignature(raw, signature, secret)) return NextResponse.json({ ok: false }, { status: 400 });

  let body: WebhookBody;
  try {
    body = JSON.parse(raw) as WebhookBody;
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
  const entity = body.payload?.payment?.entity;
  if (!entity?.order_id || !entity.id) return NextResponse.json({ ok: true });

  const pay = await prisma.payment.findUnique({ where: { razorpayOrderId: entity.order_id } });
  if (!pay) return NextResponse.json({ ok: true });

  if (body.event === "payment.captured") {
    // The amount must match what we asked the gateway to collect.
    if (entity.amount === pay.amountInr * 100) {
      const res = await prisma.payment.updateMany({ where: { id: pay.id, status: "pending" }, data: { status: "verified", razorpayPaymentId: entity.id } });
      if (res.count > 0) await afterPaymentVerified(pay.id);
    }
  } else if (body.event === "payment.failed") {
    await prisma.payment.updateMany({ where: { id: pay.id, status: "pending" }, data: { status: "failed" } });
  }
  return NextResponse.json({ ok: true });
}
