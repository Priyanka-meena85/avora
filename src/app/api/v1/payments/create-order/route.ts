import { NextResponse } from "next/server";
import { z } from "zod";
import { getStaff } from "@/lib/admin-guard";
import { audit } from "@/lib/audit";
import { bookingPaymentSummary } from "@/lib/payments";
import { prisma } from "@/lib/prisma";
import { createRazorpayOrder, razorpayConfigured } from "@/lib/razorpay";

const schema = z.object({ bookingId: z.string().min(1), amountInr: z.number().int().min(1).max(100_000_000) });

export async function POST(request: Request) {
  const staff = await getStaff("payments", "manage");
  if (!staff) return NextResponse.json({ success: false, message: "Unauthorised." }, { status: 401 });
  if (!razorpayConfigured()) return NextResponse.json({ success: false, message: "Razorpay is not configured." }, { status: 503 });

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ success: false, message: "Invalid input." }, { status: 400 });
  const { bookingId, amountInr } = parsed.data;

  const booking = await prisma.booking.findFirst({ where: { id: bookingId, deletedAt: null } });
  if (!booking || booking.status === "cancelled") return NextResponse.json({ success: false, message: "Booking not payable." }, { status: 404 });
  const { due } = await bookingPaymentSummary(booking.id, booking.totalInr);
  if (amountInr > due) return NextResponse.json({ success: false, message: "Amount exceeds balance due." }, { status: 400 });

  try {
    const order = await createRazorpayOrder(amountInr, booking.number);
    const pay = await prisma.payment.create({
      data: { bookingId, amountInr, method: "razorpay", status: "pending", razorpayOrderId: order.id, idempotencyKey: `rzp:${order.id}`, createdById: staff.id },
    });
    await audit(staff, "payment.order", "Payment", pay.id, { orderId: order.id, amountInr });
    return NextResponse.json({ success: true, message: "Order created", data: { orderId: order.id, amountInr, keyId: process.env.RAZORPAY_KEY_ID } }, { status: 201 });
  } catch (error) {
    console.error("[payments] create-order failed:", error);
    return NextResponse.json({ success: false, message: "Could not create the payment order." }, { status: 502 });
  }
}
