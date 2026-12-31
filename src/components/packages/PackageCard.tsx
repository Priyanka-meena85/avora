"use client";

import Image from "next/image";
import Link from "next/link";
import { Star, ArrowRight } from "lucide-react";
import { TourPackage } from "@/types";
import { useCurrency } from "@/lib/currency";
import { formatLocation } from "@/lib/format";

export default function PackageCard({ pkg }: { pkg: TourPackage }) {
  const { format } = useCurrency();

  return (
    <Link
      href={`/packages/${pkg.slug}`}
      className="group flex flex-col overflow-hidden rounded-sm bg-white shadow-sm transition-all duration-300 ease-out hover:-translate-y-1.5 hover:shadow-xl"
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden">
        <Image
          src={pkg.image}
          alt={pkg.title}
          fill
          sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw"
          className="object-cover transition-transform duration-700 group-hover:scale-105"
        />
        {pkg.bestseller && (
          <span className="absolute left-3 top-3 rounded-sm bg-gold px-3 py-1 text-[11px] font-semibold uppercase tracking-wide text-charcoal">
            Bestseller
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-3 p-5">
        <div className="flex items-center justify-between text-xs text-charcoal/70">
          <span>{formatLocation(pkg.destinationName, pkg.country)}</span>
          <span className="flex items-center gap-1">
            <Star size={13} className="fill-gold text-gold" />
            {pkg.rating} ({pkg.reviewCount})
          </span>
        </div>
        <h3 className="font-display text-xl font-semibold text-forest leading-snug">
          {pkg.title}
        </h3>
        <p className="text-sm text-charcoal/70">
          {pkg.durationDays} Days / {pkg.durationNights} Nights
        </p>
        <div className="mt-auto flex items-end justify-between border-t border-charcoal/10 pt-4">
          <div>
            <span className="block text-[11px] uppercase tracking-wide text-charcoal/70">
              Starting from
            </span>
            <span className="font-display text-lg font-semibold text-charcoal">
              {format(pkg.priceFromInr)}
            </span>
            <span className="block text-[10px] text-charcoal/50">Flights not included</span>
          </div>
          <span className="flex items-center gap-1 text-[13px] font-semibold uppercase tracking-wide text-forest">
            View Details
            <ArrowRight size={14} className="transition-transform duration-300 group-hover:translate-x-1" />
          </span>
        </div>
      </div>
    </Link>
  );
}
