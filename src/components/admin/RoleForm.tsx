"use client";

import { useActionState } from "react";
import { setRole, type TeamResult } from "@/app/admin/team/actions";
import { ROLE_LABELS, type Role } from "@/lib/permissions";

export default function RoleForm({ presetEmail }: { presetEmail?: string }) {
  const [state, action, pending] = useActionState<TeamResult | null, FormData>(setRole, null);
  return (
    <form action={action} className="flex flex-wrap items-center gap-2 text-sm">
      <input
        name="email"
        type="email"
        required
        defaultValue={presetEmail}
        placeholder="user@example.com"
        className="min-w-60 rounded-sm border border-charcoal/15 bg-white px-3 py-2"
      />
      <select name="role" defaultValue="sales" className="rounded-sm border border-charcoal/15 bg-white px-3 py-2">
        {(Object.keys(ROLE_LABELS) as Role[]).map((r) => (
          <option key={r} value={r}>
            {ROLE_LABELS[r]}
          </option>
        ))}
      </select>
      <button disabled={pending} className="rounded-sm bg-forest px-4 py-2 font-semibold text-white hover:bg-forest-light disabled:opacity-60">
        {pending ? "Saving…" : "Set role"}
      </button>
      {state && <span className={state.ok ? "text-forest" : "text-red-600"}>{state.ok ? state.message : state.error}</span>}
    </form>
  );
}
