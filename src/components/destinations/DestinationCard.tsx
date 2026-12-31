import Image from "next/image";
import Link from "next/link";
import { Destination } from "@/types";

export default function DestinationCard({
  destination,
  size = "default",
}: {
  destination: Destination;
  size?: "default" | "large";
}) {
  return (
    <Link
      href={`/destinations/${destination.slug}`}
      className={`group relative block overflow-hidden rounded-sm shadow-sm transition-all duration-500 ease-out hover:-translate-y-1.5 hover:shadow-xl ${
        size === "large" ? "aspect-[4/5]" : "aspect-[3/4]"
      }`}
    >
      <Image
        src={destination.image}
        alt={destination.name}
        fill
        sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw"
        className="object-cover transition-transform duration-700 ease-out group-hover:scale-110"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-charcoal/80 via-charcoal/10 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 flex flex-col gap-1 p-5">
        {destination.country !== destination.name && (
          <span className="text-[11px] font-semibold uppercase tracking-[0.15em] text-gold">
            {destination.country}
          </span>
        )}
        <h3 className="font-display text-2xl font-semibold text-white transition-transform duration-500 group-hover:-translate-y-0.5">
          {destination.name}
        </h3>
        <p className="max-h-0 overflow-hidden text-xs text-white/75 opacity-0 transition-all duration-500 group-hover:max-h-6 group-hover:opacity-100">
          {destination.packageCount} curated {destination.packageCount === 1 ? "journey" : "journeys"}
        </p>
      </div>
    </Link>
  );
}
