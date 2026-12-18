"use client";

import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";

const categories = [
  { value: "", label: "Any Category" },
  { value: "domestic", label: "Domestic" },
  { value: "international", label: "International" },
  { value: "luxury", label: "Luxury Holidays" },
  { value: "honeymoon", label: "Honeymoon" },
  { value: "family", label: "Family" },
  { value: "adventure", label: "Adventure" },
  { value: "group", label: "Group Tours" },
];

const budgets = [
  { value: "", label: "Any Budget" },
  { value: "0-100000", label: "Under ₹1,00,000" },
  { value: "100000-200000", label: "₹1,00,000 – ₹2,00,000" },
  { value: "200000-999999999", label: "₹2,00,000+" },
];

export default function SearchBar() {
  const router = useRouter();
  const [destination, setDestination] = useState("");
  const [category, setCategory] = useState("");
  const [budget, setBudget] = useState("");
  const [adults, setAdults] = useState(2);
  const [children, setChildren] = useState(0);

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const params = new URLSearchParams();
    if (destination) params.set("q", destination);
    if (category) params.set("category", category);
    if (budget) params.set("budget", budget);
    params.set("adults", String(adults));
    params.set("children", String(children));
    router.push(`/explore-tours?${params.toString()}`);
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="w-full max-w-5xl rounded-sm bg-white/95 p-3 shadow-2xl backdrop-blur-sm md:p-4"
    >
      <div className="grid grid-cols-1 gap-3 md:grid-cols-[1.4fr_1fr_1fr_1fr_auto]">
        <label className="flex flex-col gap-1 border-b border-charcoal/10 px-3 py-2 md:border-b-0 md:border-r">
          <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-charcoal/50">
            Destination
          </span>
          <input
            type="text"
            value={destination}
            onChange={(e) => setDestination(e.target.value)}
            placeholder="Where to? e.g. Bali, Switzerland"
            className="bg-transparent text-sm text-charcoal placeholder:text-charcoal/40 focus:outline-none"
          />
        </label>

        <label className="flex flex-col gap-1 border-b border-charcoal/10 px-3 py-2 md:border-b-0 md:border-r">
          <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-charcoal/50">
            Category
          </span>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="bg-transparent text-sm text-charcoal focus:outline-none"
          >
            {categories.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-1 border-b border-charcoal/10 px-3 py-2 md:border-b-0 md:border-r">
          <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-charcoal/50">
            Budget
          </span>
          <select
            value={budget}
            onChange={(e) => setBudget(e.target.value)}
            className="bg-transparent text-sm text-charcoal focus:outline-none"
          >
            {budgets.map((b) => (
              <option key={b.value} value={b.value}>
                {b.label}
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-1 px-3 py-2">
          <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-charcoal/50">
            Travellers
          </span>
          <div className="flex items-center gap-2 text-sm text-charcoal">
            <StepperField label="Adults" value={adults} min={1} onChange={setAdults} />
            <span className="text-charcoal/30">/</span>
            <StepperField label="Children" value={children} min={0} onChange={setChildren} />
          </div>
        </label>

        <button
          type="submit"
          className="rounded-sm bg-forest px-8 py-3 text-[13px] font-semibold uppercase tracking-[0.08em] text-white transition-colors hover:bg-forest-light md:px-10"
        >
          Explore Journeys
        </button>
      </div>
    </form>
  );
}

function StepperField({
  label,
  value,
  min,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  onChange: (v: number) => void;
}) {
  return (
    <div className="flex items-center gap-1.5" aria-label={label}>
      <button
        type="button"
        onClick={() => onChange(Math.max(min, value - 1))}
        className="h-5 w-5 rounded-full border border-charcoal/20 text-xs leading-none text-charcoal/70 hover:border-forest hover:text-forest"
        aria-label={`Decrease ${label}`}
      >
        −
      </button>
      <span className="w-4 text-center">{value}</span>
      <button
        type="button"
        onClick={() => onChange(value + 1)}
        className="h-5 w-5 rounded-full border border-charcoal/20 text-xs leading-none text-charcoal/70 hover:border-forest hover:text-forest"
        aria-label={`Increase ${label}`}
      >
        +
      </button>
    </div>
  );
}
