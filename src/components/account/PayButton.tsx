"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { btnCls, inputCls, labelCls } from "@/components/admin/ui";

interface RazorpayHandlerResponse {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}
interface RazorpayInstance {
  open(): void;
  on(event: string, cb: () => void): void;
}
declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => RazorpayInstance;
  }
}

function loadScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if (window.Razorpay) return resolve(true);
    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.onload = () => resolve(true);
    s.onerror = () => resolve(false);
    document.body.appendChild(s);
  });
}

export default function PayButton({
  bookingId,
  due,
  advance,
  customerName,
  customerEmail,
}: {
  bookingId: string;
  due: number;
  advance: number;
  customerName: string;
  customerEmail: string;
}) {
  const router = useRouter();
  const [amount, setAmount] = useState(Math.min(due, advance > 0 ? advance : due));
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  async function pay() {
    setMsg(null);
    if (!Number.isInteger(amount) || amount < 1 || amount > due) return setMsg({ ok: false, text: `Enter a whole amount up to ₹${due.toLocaleString("en-IN")}.` });
    setBusy(true);
    try {
      const res = await fetch("/api/v1/my/payments/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bookingId, amountInr: amount }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success) return setMsg({ ok: false, text: json?.message ?? "Could not start the payment." });
      if (!(await loadScript()) || !window.Razorpay) return setMsg({ ok: false, text: "Couldn't load the payment window. Check your connection and try again." });

      const rzp = new window.Razorpay({
        key: json.data.keyId,
        order_id: json.data.orderId,
        amount: json.data.amountInr * 100,
        currency: "INR",
        name: "Avora",
        prefill: { name: customerName, email: customerEmail },
        theme: { color: "#173c33" },
        // The browser's "success" is only a hint: the server re-checks the signature before marking paid.
        handler: async (r: RazorpayHandlerResponse) => {
          const v = await fetch("/api/v1/payments/verify", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(r) });
          const vj = await v.json().catch(() => null);
          setMsg(v.ok && vj?.success ? { ok: true, text: "Payment received. Thank you!" } : { ok: false, text: "We couldn't verify the payment yet. If money was deducted it will be confirmed shortly." });
          router.refresh();
        },
        modal: { ondismiss: () => setBusy(false) },
      });
      rzp.on("payment.failed", () => setMsg({ ok: false, text: "Payment failed. You haven't been charged for this attempt." }));
      rzp.open();
    } catch {
      setMsg({ ok: false, text: "Something went wrong. Please try again." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-wrap items-end gap-3">
      <label className={labelCls}>
        Amount to pay (₹)
        <input type="number" min={1} max={due} value={amount} onChange={(e) => setAmount(Number(e.target.value))} className={`${inputCls} w-40`} />
      </label>
      <button type="button" onClick={pay} disabled={busy} className={`${btnCls} disabled:opacity-60`}>
        {busy ? "Please wait…" : "Pay securely"}
      </button>
      {msg && <p role="status" className={`w-full text-sm ${msg.ok ? "text-forest" : "text-red-600"}`}>{msg.text}</p>}
    </div>
  );
}
