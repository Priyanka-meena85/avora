"use client";

import { useActionState } from "react";
import { verifyStaffCode } from "./actions";

export default function CodeForm() {
  const [state, action, pending] = useActionState(verifyStaffCode, null);
  return (
    <form action={action} className="mt-6 flex flex-col gap-4">
      <input name="code" maxLength={12} required autoFocus autoComplete="one-time-code" placeholder="123456 or recovery code" className="rounded-sm border border-charcoal/15 bg-white px-4 py-3 text-center text-xl tracking-[0.2em]" />
      <button disabled={pending} className="rounded-sm bg-forest px-6 py-3 text-[13px] font-semibold uppercase tracking-[0.08em] text-white hover:bg-forest-light disabled:opacity-60">{pending ? "Checking…" : "Continue"}</button>
      {state?.error && <p role="alert" className="text-sm text-red-600">{state.error}</p>}
    </form>
  );
}
