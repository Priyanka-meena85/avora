"use client";

import { useState } from "react";
import Link from "next/link";
import { TourPackage } from "@/types";
import AnimatedNumber from "@/components/motion/AnimatedNumber";
import { useCurrency } from "@/lib/currency";

export default function BookingCard({ pkg }: { pkg: TourPackage }) {
  const [adults, setAdults] = useState(2);
  const [children, setChildren] = useState(0);
  const { convert, format, formatConverted } = useCurrency();

  const total = pkg.priceFromInr * adults + Math.round(pkg.priceFromInr * 0.5) * children;

  const enquiryHref = `/custom-trip-planner?package=${pkg.slug}&adults=${adults}&children=${children}`;

  return (
    <div className="rounded-sm border border-charcoal/10 bg-white p-6 shadow-lg">
      <div className="flex items-baseline justify-between">
        <span className="text-xs uppercase tracking-wide text-charcoal/50">Starting from</span>
        <span className="text-xs uppercase tracking-wide text-charcoal/50">Per Adult</span>
      </div>
      <div className="font-display mt-1 text-3xl font-semibold text-forest">
        {format(pkg.priceFromInr)}
      </div>

      <div className="mt-6 flex flex-col gap-4">
        <Field label="Departure Date">
          <input
            type="date"
            className="w-full bg-transparent text-sm text-charcoal focus:outline-none"
          />
        </Field>

        <Field label="Adults">
          <Stepper value={adults} min={1} onChange={setAdults} />
        </Field>

        <Field label="Children">
          <Stepper value={children} min={0} onChange={setChildren} />
        </Field>
      </div>

      <div className="mt-6 flex items-center justify-between border-t border-charcoal/10 pt-4 text-sm">
        <span className="text-charcoal/60">Estimated total</span>
        <span className="font-display text-lg font-semibold text-charcoal">
          <AnimatedNumber value={convert(total)} format={formatConverted} />
        </span>
      </div>

      <Link
        href={enquiryHref}
        className="mt-5 flex w-full items-center justify-center rounded-sm bg-forest px-6 py-3.5 text-[13px] font-semibold uppercase tracking-[0.08em] text-white transition-all duration-200 hover:bg-forest-light active:scale-[0.98]"
      >
        Request to Book
      </Link>
      <p className="mt-3 text-center text-xs text-charcoal/50">
        Submits an enquiry to our travel designers — secure online payment launches in a later
        phase of this build.
      </p>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1 border-b border-charcoal/10 pb-3">
      <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-charcoal/50">
        {label}
      </span>
      {children}
    </label>
  );
}

function Stepper({
  value,
  min,
  onChange,
}: {
  value: number;
  min: number;
  onChange: (v: number) => void;
}) {
  return (
    <div className="flex items-center gap-3 text-sm text-charcoal">
      <button
        type="button"
        onClick={() => onChange(Math.max(min, value - 1))}
        className="h-6 w-6 rounded-full border border-charcoal/20 text-sm leading-none transition-all duration-150 hover:border-forest hover:text-forest active:scale-90"
      >
        −
      </button>
      <span className="w-4 text-center tabular-nums">{value}</span>
      <button
        type="button"
        onClick={() => onChange(value + 1)}
        className="h-6 w-6 rounded-full border border-charcoal/20 text-sm leading-none transition-all duration-150 hover:border-forest hover:text-forest active:scale-90"
      >
        +
      </button>
    </div>
  );
}
