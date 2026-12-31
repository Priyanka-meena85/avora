import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Image from "next/image";
import { Star, Check, X as XIcon } from "lucide-react";
import Container from "@/components/ui/Container";
import BookingCard from "@/components/packages/BookingCard";
import JsonLd from "@/components/seo/JsonLd";
import MapEmbed from "@/components/ui/MapEmbed";
import SaveButton from "@/components/account/SaveButton";
import Reveal, { RevealGroup, RevealItem } from "@/components/motion/Reveal";
import { getCatalog } from "@/lib/catalog";
import { getUpcomingDepartures } from "@/lib/departures";
import { articleFor, formatLocation } from "@/lib/format";

// Departure dates are managed in /admin; re-check periodically as a safety net.
export const revalidate = 300;

const standardInclusions = [
  "Accommodation as per itinerary",
  "Daily breakfast",
  "Airport and intercity transfers",
  "English-speaking local guide where applicable",
  "All applicable taxes and service fees",
];

const standardExclusions = [
  "International/domestic airfare unless stated",
  "Visa fees",
  "Travel insurance",
  "Personal expenses and optional activities",
];

export async function generateStaticParams() {
  const { packages } = await getCatalog();
  return packages.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { getPackageBySlug } = await getCatalog();
  const { slug } = await params;
  const pkg = getPackageBySlug(slug);
  if (!pkg) return {};
  return {
    title: `${pkg.title} — ${pkg.durationDays}D/${pkg.durationNights}N ${pkg.destinationName} tour package`,
    description: `${pkg.durationDays} days / ${pkg.durationNights} nights in ${formatLocation(pkg.destinationName, pkg.country)}. ${pkg.highlights[0]}. ${pkg.category} tour package from INR ${pkg.priceFromInr.toLocaleString("en-IN")}.`,
    alternates: { canonical: `/packages/${pkg.slug}` },
    openGraph: { type: "website", title: pkg.title, description: `${pkg.durationDays} days in ${formatLocation(pkg.destinationName, pkg.country)} — from INR ${pkg.priceFromInr.toLocaleString("en-IN")} per adult.`, images: [{ url: pkg.image }] },
    twitter: { card: "summary_large_image", images: [pkg.image] },
  };
}

export default async function PackageDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { getPackageBySlug, packages } = await getCatalog();
  const { slug } = await params;
  const pkg = getPackageBySlug(slug);
  if (!pkg || !packages.some((p) => p.slug === slug)) notFound();
  const departures = await getUpcomingDepartures(pkg.slug);

  return (
    <>
      <JsonLd data={{ "@context": "https://schema.org", "@type": "TouristTrip", name: pkg.title, description: pkg.overview ?? pkg.highlights.join(". "), image: pkg.image, touristType: pkg.category, itinerary: { "@type": "ItemList", numberOfItems: pkg.durationDays }, offers: { "@type": "Offer", priceCurrency: "INR", price: pkg.priceFromInr, availability: "https://schema.org/InStock", url: `/packages/${pkg.slug}` }, ...(pkg.reviewCount > 0 ? { aggregateRating: { "@type": "AggregateRating", ratingValue: pkg.rating, reviewCount: pkg.reviewCount } } : {}) }} />
      <section className="relative h-[55vh] min-h-[380px] w-full overflow-hidden">
        <Image
          src={pkg.image}
          alt={pkg.title}
          fill
          priority
          sizes="100vw"
          className="animate-ken-burns object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-charcoal/75 via-charcoal/10 to-transparent" />
        <Container className="absolute inset-x-0 bottom-0 z-10 pb-10 text-white">
          <Reveal>
            <span className="text-[12px] font-semibold uppercase tracking-[0.25em] text-gold">
              {formatLocation(pkg.destinationName, pkg.country)}
            </span>
            <h1 className="font-display mt-3 max-w-2xl text-4xl font-medium md:text-5xl">
              {pkg.title}
            </h1>
            <div className="mt-3 flex flex-wrap items-center gap-4 text-sm text-white/85">
              <span>
                {pkg.durationDays} Days / {pkg.durationNights} Nights
              </span>
              <span className="flex items-center gap-1">
                <Star size={14} className="fill-gold text-gold" />
                {pkg.rating} ({pkg.reviewCount} reviews)
              </span>
            </div>
          </Reveal>
        </Container>
      </section>

      <section className="bg-ivory py-16">
        <Container>
          <div className="grid grid-cols-1 gap-12 lg:grid-cols-[1fr_380px]">
            <div className="flex flex-col gap-14">
              <Reveal>
                <h2 className="font-display mb-4 text-2xl font-semibold text-forest">Overview</h2>
                <p className="leading-relaxed text-charcoal/75">
                  {pkg.overview ?? `${articleFor(pkg.durationDays)} ${pkg.durationDays}-day journey through ${formatLocation(pkg.destinationName, pkg.country)}, blending signature experiences with time to travel at your own pace. Itinerary pacing, stays and inclusions below reflect this package as currently configured.`}
                </p>
              </Reveal>

              <div>
                <Reveal>
                  <h2 className="font-display mb-4 text-2xl font-semibold text-forest">
                    Tour Highlights
                  </h2>
                </Reveal>
                <RevealGroup className="grid grid-cols-1 gap-3 sm:grid-cols-2" stagger={0.08}>
                  {pkg.highlights.map((h) => (
                    <RevealItem key={h} className="flex items-start gap-2 text-sm text-charcoal/80">
                      <Check size={16} className="mt-0.5 shrink-0 text-gold-deep" />
                      {h}
                    </RevealItem>
                  ))}
                </RevealGroup>
              </div>

              <div>
                <Reveal>
                  <h2 className="font-display mb-4 text-2xl font-semibold text-forest">
                    Daily Itinerary
                  </h2>
                </Reveal>
                <RevealGroup
                  className="flex flex-col divide-y divide-charcoal/10 rounded-sm border border-charcoal/10 bg-white"
                  stagger={0.05}
                >
                  {(pkg.itinerary && pkg.itinerary.length > 0 ? pkg.itinerary : Array.from({ length: pkg.durationDays }, () => null)).map((day, i) => (
                    <RevealItem key={i} className="flex gap-5 p-5">
                      <span className="font-display shrink-0 text-lg font-semibold text-gold-deep">
                        Day {i + 1}
                      </span>
                      <p className="text-sm text-charcoal/70">
                        {day ? <><strong className="text-charcoal">{day.title}.</strong> {day.description}</> : i === 0
                          ? `Arrive in ${pkg.destinationName} and settle into your stay.`
                          : i === pkg.durationDays - 1
                            ? "Final breakfast and departure transfer."
                            : "Guided experiences and leisure time as per the final confirmed itinerary."}
                      </p>
                    </RevealItem>
                  ))}
                </RevealGroup>
              </div>

              <Reveal className="grid grid-cols-1 gap-10 sm:grid-cols-2">
                <div>
                  <h3 className="font-display mb-3 text-xl font-semibold text-forest">
                    Inclusions
                  </h3>
                  <ul className="flex flex-col gap-2">
                    {(pkg.inclusions?.length ? pkg.inclusions : standardInclusions).map((item) => (
                      <li key={item} className="flex items-start gap-2 text-sm text-charcoal/75">
                        <Check size={15} className="mt-0.5 shrink-0 text-forest" />
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <h3 className="font-display mb-3 text-xl font-semibold text-forest">
                    Exclusions
                  </h3>
                  <ul className="flex flex-col gap-2">
                    {(pkg.exclusions?.length ? pkg.exclusions : standardExclusions).map((item) => (
                      <li key={item} className="flex items-start gap-2 text-sm text-charcoal/75">
                        <XIcon size={15} className="mt-0.5 shrink-0 text-charcoal/70" />
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              </Reveal>

              {pkg.gallery && pkg.gallery.length > 0 && (
                <div>
                  <h2 className="font-display mb-4 text-2xl font-semibold text-forest">Gallery</h2>
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                    {pkg.gallery.map((src) => (
                      <div key={src} className="relative aspect-[4/3] overflow-hidden rounded-sm">
                        <Image src={src} alt={`${pkg.title} photo`} fill sizes="(min-width: 640px) 33vw, 50vw" className="object-cover" />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <h2 className="font-display mb-4 text-2xl font-semibold text-forest">Location</h2>
                <MapEmbed query={formatLocation(pkg.destinationName, pkg.country)} title={`Map of ${pkg.destinationName}`} />
              </div>

              <Reveal className="rounded-sm bg-sage/40 p-6 text-sm text-charcoal/75">
                <h3 className="font-display mb-2 text-lg font-semibold text-forest">
                  Cancellation Policy
                </h3>
                <p>
                  Full refund up to 30 days before departure, 50% refund between 15–29 days, and
                  no refund within 14 days of departure. Exact terms are confirmed at booking.
                </p>
              </Reveal>
            </div>

            <div className="lg:sticky lg:top-28 lg:self-start">
              <Reveal variants={{ hidden: { opacity: 0, x: 20 }, show: { opacity: 1, x: 0, transition: { duration: 0.6 } } }}>
                <BookingCard pkg={pkg} departures={departures} />
                <div className="mt-3 flex justify-center"><SaveButton slug={pkg.slug} /></div>
              </Reveal>
            </div>
          </div>
        </Container>
      </section>
    </>
  );
}
