import type { Metadata } from "next";
import Image from "next/image";
import PageHero from "@/components/ui/PageHero";
import Container from "@/components/ui/Container";
import Reveal, { RevealGroup, RevealItem } from "@/components/motion/Reveal";
import { clipReveal } from "@/lib/motion";
import { whyChooseUs, images } from "@/lib/demo-data";
import { siteConfig } from "@/config/site";

export const metadata: Metadata = {
  title: "About Us",
  description: `About ${siteConfig.name} — our story, values and approach to travel.`,
};

export default function AboutPage() {
  return (
    <>
      <PageHero
        eyebrow="Our Story"
        title="About Us"
        description={`We exist to make exceptional travel feel effortless, from the first enquiry to the moment you're home.`}
        image={images.forestRoad}
      />

      <section className="bg-ivory py-16">
        <Container className="grid grid-cols-1 items-center gap-12 lg:grid-cols-2">
          <Reveal variants={clipReveal} className="relative aspect-[4/3] overflow-hidden rounded-sm">
            <Image
              src={images.switzerland}
              alt="Alpine landscape"
              fill
              sizes="(min-width: 1024px) 50vw, 100vw"
              className="object-cover"
            />
          </Reveal>
          <Reveal className="flex flex-col gap-4">
            <h2 className="font-display text-3xl font-medium text-forest">
              Journeys Designed Around You
            </h2>
            <p className="leading-relaxed text-charcoal/75">
              We believe travel should feel considered, not generic. Every itinerary we curate is
              shaped by real destination knowledge, honest pricing and a small team of travel
              designers who stay reachable throughout your trip.
            </p>
            <p className="leading-relaxed text-charcoal/75">
              We work with a deliberately focused set of destinations and stays, so that what we
              recommend is something our team can genuinely stand behind, not just a listing.
            </p>
          </Reveal>
        </Container>
      </section>

      <section className="bg-sage/40 py-16">
        <Container>
          <Reveal>
            <h2 className="font-display mb-10 text-center text-3xl font-medium text-forest">
              What Guides Us
            </h2>
          </Reveal>
          <RevealGroup className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {whyChooseUs.map((item) => (
              <RevealItem key={item.title} className="text-center">
                <h3 className="font-display text-lg font-semibold text-forest">{item.title}</h3>
                <p className="mt-2 text-sm text-charcoal/70">{item.description}</p>
              </RevealItem>
            ))}
          </RevealGroup>
        </Container>
      </section>
    </>
  );
}
