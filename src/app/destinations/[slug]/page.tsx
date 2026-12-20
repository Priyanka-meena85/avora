import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Container from "@/components/ui/Container";
import PackageGrid from "@/components/packages/PackageGrid";
import ParallaxImage from "@/components/motion/ParallaxImage";
import Reveal from "@/components/motion/Reveal";
import { destinations, getDestinationBySlug } from "@/lib/demo-data";
import { getCatalog } from "@/lib/catalog";

export function generateStaticParams() {
  return destinations.map((d) => ({ slug: d.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const destination = getDestinationBySlug(slug);
  if (!destination) return {};
  return {
    title: destination.name,
    description: `${destination.tagline} — curated tour packages for ${destination.name}, ${destination.country}.`,
  };
}

export default async function DestinationDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { getPackagesByDestination } = await getCatalog();
  const { slug } = await params;
  const destination = getDestinationBySlug(slug);
  if (!destination) notFound();

  const pkgs = getPackagesByDestination(slug);

  return (
    <>
      <section className="relative flex h-[60vh] min-h-[420px] w-full items-end overflow-hidden">
        <ParallaxImage src={destination.image} alt={destination.name} priority strength={50} />
        <div className="absolute inset-0 bg-gradient-to-t from-charcoal/80 via-charcoal/20 to-transparent" />
        <Container className="relative z-10 pb-14 text-white">
          <Reveal>
            <span className="text-[12px] font-semibold uppercase tracking-[0.25em] text-gold">
              {destination.country}
            </span>
            <h1 className="font-display mt-3 text-5xl font-medium md:text-6xl">
              {destination.name}
            </h1>
            <p className="mt-3 max-w-lg text-white/80">{destination.tagline}</p>
          </Reveal>
        </Container>
      </section>

      <section className="bg-ivory py-16">
        <Container>
          <Reveal>
            <h2 className="font-display mb-8 text-2xl font-semibold text-forest">
              Journeys in {destination.name}
            </h2>
          </Reveal>
          <PackageGrid pkgs={pkgs} />
        </Container>
      </section>
    </>
  );
}
