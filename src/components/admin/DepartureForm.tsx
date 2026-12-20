"use client";

import { useActionState, useState } from "react";
import { addDepartures, type ActionResult } from "@/app/admin/departures/actions";
import { WEEKDAYS } from "@/lib/departures";

const input =
  "w-full rounded-sm border border-charcoal/15 bg-white px-3 py-2 text-sm text-charcoal focus:border-forest focus:outline-none";
const label = "flex flex-col gap-1 text-[11px] font-semibold uppercase tracking-[0.1em] text-charcoal/50";

export default function DepartureForm({ selectedSlug }: { selectedSlug: string }) {
  const [state, action, pending] = useActionState<ActionResult | null, FormData>(addDepartures, null);
  const [mode, setMode] = useState<"single" | "recurring">("single");

  return (
    <form action={action} className="flex flex-col gap-5 rounded-sm border border-charcoal/10 bg-white p-6">
      <input type="hidden" name="packageSlug" value={selectedSlug} />
      <input type="hidden" name="mode" value={mode} />

      <div className="flex gap-2 text-sm">
        {(["single", "recurring"] as const).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => setMode(m)}
            className={`rounded-sm px-4 py-2 font-medium transition-colors ${
              mode === m ? "bg-forest text-white" : "bg-ivory text-charcoal/70 hover:text-forest"
            }`}
          >
            {m === "single" ? "Specific date" : "Repeat on days"}
          </button>
        ))}
      </div>

      {mode === "single" ? (
        <label className={label}>
          Departure date
          <input type="date" name="date" required className={input} />
        </label>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className={label}>
              From
              <input type="date" name="from" required className={input} />
            </label>
            <label className={label}>
              To
              <input type="date" name="to" required className={input} />
            </label>
          </div>
          <fieldset className="flex flex-wrap gap-2">
            <legend className="mb-1 text-[11px] font-semibold uppercase tracking-[0.1em] text-charcoal/50">
              Days of the week
            </legend>
            {WEEKDAYS.map((d, i) => (
              <label
                key={d}
                className="flex cursor-pointer items-center gap-1.5 rounded-sm border border-charcoal/15 px-3 py-1.5 text-sm has-[:checked]:border-forest has-[:checked]:bg-forest has-[:checked]:text-white"
              >
                <input type="checkbox" name="weekday" value={i} className="sr-only" />
                {d}
              </label>
            ))}
          </fieldset>
        </>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <label className={label}>
          Seats (optional)
          <input type="number" name="seats" min={1} placeholder="e.g. 20" className={input} />
        </label>
        <label className={label}>
          Price per adult, INR (optional)
          <input type="number" name="priceInr" min={1} placeholder="Uses package price" className={input} />
        </label>
      </div>

      <div className="flex items-center gap-4">
        <button
          type="submit"
          disabled={pending}
          className="rounded-sm bg-forest px-6 py-3 text-[13px] font-semibold uppercase tracking-[0.08em] text-white transition-colors hover:bg-forest-light disabled:opacity-60"
        >
          {pending ? "Saving…" : "Add dates"}
        </button>
        {state && (
          <p className={`text-sm ${state.ok ? "text-forest" : "text-red-600"}`} role="status">
            {state.ok ? state.message : state.error}
          </p>
        )}
      </div>
    </form>
  );
}
