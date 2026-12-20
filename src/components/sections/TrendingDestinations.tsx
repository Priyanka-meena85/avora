import Container from "@/components/ui/Container";
import SectionHeading from "@/components/ui/SectionHeading";
import DestinationCard from "@/components/destinations/DestinationCard";
import { ButtonLink } from "@/components/ui/Button";
import Reveal, { RevealGroup, RevealItem } from "@/components/motion/Reveal";
import { getCatalog } from "@/lib/catalog";

export default async function TrendingDestinations() {
  const featured = (await getCatalog()).destinations.slice(0, 4);

  return (
    <section className="bg-ivory py-24">
      <Container>
        <div className="flex flex-col gap-10">
          <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-end">
            <Reveal>
              <SectionHeading
                eyebrow="Trending Now"
                title="Destinations Our Travellers Love"
                description="From alpine villages to island lagoons, these are the places shaping our travellers' journeys this season."
              />
            </Reveal>
            <Reveal delay={0.15}>
              <ButtonLink href="/destinations" variant="ghost" showArrow>
                View All Destinations
              </ButtonLink>
            </Reveal>
          </div>

          <RevealGroup className="grid grid-cols-2 gap-5 md:grid-cols-4">
            {featured.map((d) => (
              <RevealItem key={d.slug}>
                <DestinationCard destination={d} />
              </RevealItem>
            ))}
          </RevealGroup>
        </div>
      </Container>
    </section>
  );
}
