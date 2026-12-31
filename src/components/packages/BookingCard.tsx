"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { TourPackage } from "@/types";
import AnimatedNumber from "@/components/motion/AnimatedNumber";
import { useCurrency } from "@/lib/currency";
import type { DepartureOption } from "@/lib/departures";
import { trackEvent } from "@/lib/analytics";

const dateFmt = new Intl.DateTimeFormat("en-IN", {
  weekday: "short",
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

export default function BookingCard({
  pkg,
  departures = [],
}: {
  pkg: TourPackage;
  departures?: DepartureOption[];
}) {
  const [date, setDate] = useState("");
  const departure = departures.find((d) => d.date === date);
  const unitPrice = departure?.priceInr ?? pkg.priceFromInr;
  const [adults, setAdults] = useState(2);
  const [children, setChildren] = useState(0);
  const { convert, format, formatConverted } = useCurrency();
  const router = useRouter();
  const [coupon, setCoupon] = useState("");
  const [showCoupon, setShowCoupon] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function bookNow() {
    setError("");
    if (!departure && !date) return setError("Choose a departure date first.");
    setBusy(true);
    try {
      const res = await fetch("/api/v1/my/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ packageSlug: pkg.slug, departureId: departure?.id, travelDate: departure ? undefined : date, adults, children, couponCode: coupon || undefined, referralCode: localStorage.getItem("avora-ref") || undefined }),
      });
      const json = await res.json().catch(() => null);
      if (res.status === 401 && json?.signIn) return router.push(`/login?callbackUrl=${encodeURIComponent(`/packages/${pkg.slug}`)}`);
      if (res.ok && json?.redirectTo) {
        trackEvent("booking_created", { package: pkg.slug });
        return router.push(json.redirectTo);
      }
      setError(json?.error ?? "Could not create the booking.");
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  const total = unitPrice * adults + Math.round(unitPrice * 0.5) * children;

  const enquiryHref = `/custom-trip-planner?package=${pkg.slug}&adults=${adults}&children=${children}${date ? `&date=${date}` : ""}`;

  return (
    <div className="rounded-sm border border-charcoal/10 bg-white p-6 shadow-lg">
      <div className="flex items-baseline justify-between">
        <span className="text-xs uppercase tracking-wide text-charcoal/70">Starting from</span>
        <span className="text-xs uppercase tracking-wide text-charcoal/70">Per Adult</span>
      </div>
      <div className="font-display mt-1 text-3xl font-semibold text-forest">
        {format(unitPrice)}
      </div>
      <p className="mt-1 text-xs text-charcoal/50">Flights not included</p>

      <div className="mt-6 flex flex-col gap-4">
        <Field label="Departure Date">
          {departures.length > 0 ? (
            <select
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full bg-transparent text-sm text-charcoal focus:outline-none"
            >
              <option value="">Select a departure</option>
              {departures.map((d) => (
                <option key={d.id} value={d.date}>
                  {dateFmt.format(new Date(`${d.date}T00:00:00Z`))}
                  {d.seats ? ` · ${d.seats} seats` : ""}
                </option>
              ))}
            </select>
          ) : (
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full bg-transparent text-sm text-charcoal focus:outline-none"
            />
          )}
        </Field>

        <Field label="Adults">
          <Stepper value={adults} min={1} onChange={setAdults} />
        </Field>

        <Field label="Children (50% of adult fare)">
          <Stepper value={children} min={0} onChange={setChildren} />
        </Field>

        {showCoupon ? (
          <Field label="Coupon code">
            <input value={coupon} onChange={(e) => setCoupon(e.target.value.toUpperCase())} maxLength={20} autoComplete="off" autoFocus className="w-full bg-transparent text-sm uppercase text-charcoal focus:outline-none" />
          </Field>
        ) : (
          <button
            type="button"
            onClick={() => setShowCoupon(true)}
            className="self-start text-xs font-semibold text-forest underline underline-offset-4"
          >
            Have a coupon?
          </button>
        )}
      </div>

      <div className="mt-6 flex items-center justify-between border-t border-charcoal/10 pt-4 text-sm">
        <span className="text-charcoal/70">Estimated total</span>
        <span className="font-display text-lg font-semibold text-charcoal">
          <AnimatedNumber value={convert(total)} format={formatConverted} />
        </span>
      </div>

      <button
        type="button"
        onClick={bookNow}
        disabled={busy}
        className="mt-5 flex w-full items-center justify-center rounded-sm bg-forest px-6 py-3.5 text-[13px] font-semibold uppercase tracking-[0.08em] text-white transition-colors hover:bg-forest-light disabled:opacity-60"
      >
        {busy ? "Booking…" : "Book now"}
      </button>
      {error && <p role="alert" className="mt-2 text-center text-xs text-red-600">{error}</p>}
      <Link href={enquiryHref} className="mt-3 flex w-full items-center justify-center rounded-sm border border-forest/30 px-6 py-3 text-[12px] font-semibold uppercase tracking-[0.08em] text-forest hover:bg-forest hover:text-white">
        Request a custom quote
      </Link>
      <p className="mt-3 text-center text-xs text-charcoal/70">
        Book online, then pay the 25% advance securely on the next page to confirm. Coupons apply to the total.
      </p>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1 border-b border-charcoal/10 pb-3">
      <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-charcoal/70">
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
