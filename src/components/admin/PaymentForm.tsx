"use client";

import { useState } from "react";
import ActionForm from "@/components/admin/ActionForm";
import { inputCls, labelCls } from "@/components/admin/ui";
import { recordPayment } from "@/app/admin/payments/actions";

export default function PaymentForm({ bookingId, due }: { bookingId: string; due: number }) {
  // One key per form fill: double-clicks and retries can't record the payment twice.
  const [key, setKey] = useState(() => crypto.randomUUID());
  return (
    <ActionForm action={recordPayment} submitLabel="Record payment" className="grid gap-3 sm:grid-cols-4" onSuccess={() => setKey(crypto.randomUUID())}>
      <input type="hidden" name="bookingId" value={bookingId} />
      <input type="hidden" name="idempotencyKey" value={key} />
      <label className={labelCls}>Amount (₹)<input name="amountInr" type="number" min={1} max={due} required className={inputCls} /></label>
      <label className={labelCls}>Method
        <select name="method" className={inputCls}>
          <option value="upi">UPI</option>
          <option value="bank_transfer">Bank transfer</option>
          <option value="cash">Cash</option>
          <option value="card">Card</option>
        </select>
      </label>
      <label className={`${labelCls} sm:col-span-2`}>Reference / transaction ID<input name="reference" className={inputCls} /></label>
    </ActionForm>
  );
}
