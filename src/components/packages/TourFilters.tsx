import { categories, budgets, durations } from "@/lib/search-options";

export default function TourFilters({
  defaults,
}: {
  defaults: { q?: string; category?: string; budget?: string; duration?: string };
}) {
  return (
    <form className="mb-10 grid grid-cols-1 gap-3 rounded-sm bg-white p-4 shadow-sm sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr_auto]" method="get">
      <label className="flex flex-col gap-1 border-b border-charcoal/10 px-1 py-1 lg:border-b-0 lg:border-r lg:px-3">
        <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-charcoal/70">
          Destination
        </span>
        <input
          type="text"
          name="q"
          defaultValue={defaults.q}
          placeholder="Where to?"
          className="bg-transparent text-sm text-charcoal placeholder:text-charcoal/70 focus:outline-none"
        />
      </label>

      <label className="flex flex-col gap-1 border-b border-charcoal/10 px-1 py-1 lg:border-b-0 lg:border-r lg:px-3">
        <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-charcoal/70">
          Category
        </span>
        <select
          name="category"
          defaultValue={defaults.category ?? ""}
          className="bg-transparent text-sm text-charcoal focus:outline-none"
        >
          {categories.map((c) => (
            <option key={c.value} value={c.value}>
              {c.label}
            </option>
          ))}
        </select>
      </label>

      <label className="flex flex-col gap-1 border-b border-charcoal/10 px-1 py-1 lg:border-b-0 lg:border-r lg:px-3">
        <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-charcoal/70">
          Budget
        </span>
        <select
          name="budget"
          defaultValue={defaults.budget ?? ""}
          className="bg-transparent text-sm text-charcoal focus:outline-none"
        >
          {budgets.map((b) => (
            <option key={b.value} value={b.value}>
              {b.label}
            </option>
          ))}
        </select>
      </label>

      <label className="flex flex-col gap-1 px-1 py-1 lg:px-3">
        <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-charcoal/70">
          Duration
        </span>
        <select
          name="duration"
          defaultValue={defaults.duration ?? ""}
          className="bg-transparent text-sm text-charcoal focus:outline-none"
        >
          {durations.map((d) => (
            <option key={d.value} value={d.value}>
              {d.label}
            </option>
          ))}
        </select>
      </label>

      <button
        type="submit"
        className="rounded-sm bg-forest px-8 py-3 text-[13px] font-semibold uppercase tracking-[0.08em] text-white transition-colors hover:bg-forest-light"
      >
        Apply Filters
      </button>
    </form>
  );
}
