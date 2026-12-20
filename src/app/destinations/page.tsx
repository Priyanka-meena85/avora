import type { Metadata } from "next";
import PageHero from "@/components/ui/PageHero";
import Container from "@/components/ui/Container";
import DestinationCard from "@/components/destinations/DestinationCard";
import { RevealGroup, RevealItem } from "@/components/motion/Reveal";
import { images } from "@/lib/demo-data";
import { getCatalog } from "@/lib/catalog";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Destinations",
  description: "Explore every destination we curate journeys for, domestic and international.",
};

export default async function DestinationsPage() {
  const { destinations } = await getCatalog();
  return (
    <>
      <PageHero
        eyebrow="Explore"
        title="Destinations"
        description="From Himalayan peaks to island lagoons — every place we design journeys for."
        image={images.heroBaliSunset}
      />
      <section className="bg-ivory py-16">
        <Container>
          <RevealGroup className="grid grid-cols-2 gap-5 md:grid-cols-4" stagger={0.06}>
            {destinations.map((d) => (
              <RevealItem key={d.slug}>
                <DestinationCard destination={d} />
              </RevealItem>
            ))}
          </RevealGroup>
        </Container>
      </section>
    </>
  );
}
