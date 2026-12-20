import { NextResponse } from "next/server";
import { sameOrigin } from "@/lib/csrf";
import { z } from "zod";
import { getPortal } from "@/lib/customer-portal";
import { startRazorpayPayment } from "@/lib/payments";
import { checkRateLimit } from "@/lib/rate-limit";
import { razorpayConfigured } from "@/lib/razorpay";

const schema = z.object({ bookingId: z.string().min(1), amountInr: z.number().int().min(1).max(100_000_000) });

/** Customer pays for THEIR OWN booking: ownership is enforced inside startRazorpayPayment. */
export async function POST(request: Request) {
  if (!sameOrigin(request)) return NextResponse.json({ ok: false, success: false, message: "Forbidden." }, { status: 403 });
  const portal = await getPortal();
  if (portal.status !== "ok") return NextResponse.json({ success: false, message: "Please sign in with a verified account." }, { status: 401 });
  if (!razorpayConfigured()) return NextResponse.json({ success: false, message: "Online payment isn't available yet. Please contact us to pay." }, { status: 503 });
  if (!(await checkRateLimit(`pay-order:${portal.user.id}`, 20, 60 * 60 * 1000))) {
    return NextResponse.json({ success: false, message: "Too many attempts. Try again later." }, { status: 429 });
  }
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ success: false, message: "Invalid input." }, { status: 400 });

  try {
    const r = await startRazorpayPayment(parsed.data.bookingId, parsed.data.amountInr, portal.user, portal.customer.id);
    if (!r.ok) return NextResponse.json({ success: false, message: r.message }, { status: r.status });
    return NextResponse.json({ success: true, message: "Order created", data: { orderId: r.orderId, amountInr: r.amountInr, keyId: r.keyId } }, { status: 201 });
  } catch (error) {
    console.error("[my/payments] create-order failed:", error);
    return NextResponse.json({ success: false, message: "Could not start the payment. Please try again." }, { status: 502 });
  }
}
