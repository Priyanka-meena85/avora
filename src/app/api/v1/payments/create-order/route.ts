import { NextResponse } from "next/server";
import { sameOrigin } from "@/lib/csrf";
import { z } from "zod";
import { getStaff } from "@/lib/admin-guard";
import { startRazorpayPayment } from "@/lib/payments";
import { razorpayConfigured } from "@/lib/razorpay";

const schema = z.object({ bookingId: z.string().min(1), amountInr: z.number().int().min(1).max(100_000_000) });

/** Staff-initiated gateway payment (e.g. sharing a payment on a customer's behalf). */
export async function POST(request: Request) {
  if (!sameOrigin(request)) return NextResponse.json({ ok: false, success: false, message: "Forbidden." }, { status: 403 });
  const staff = await getStaff("payments", "manage");
  if (!staff) return NextResponse.json({ success: false, message: "Unauthorised." }, { status: 401 });
  if (!razorpayConfigured()) return NextResponse.json({ success: false, message: "Razorpay is not configured." }, { status: 503 });
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ success: false, message: "Invalid input." }, { status: 400 });

  try {
    const r = await startRazorpayPayment(parsed.data.bookingId, parsed.data.amountInr, staff);
    if (!r.ok) return NextResponse.json({ success: false, message: r.message }, { status: r.status });
    return NextResponse.json({ success: true, message: "Order created", data: { orderId: r.orderId, amountInr: r.amountInr, keyId: r.keyId } }, { status: 201 });
  } catch (error) {
    console.error("[payments] create-order failed:", error);
    return NextResponse.json({ success: false, message: "Could not create the payment order." }, { status: 502 });
  }
}
