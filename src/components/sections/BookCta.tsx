import Link from "next/link";
import Container from "@/components/ui/Container";
import { ButtonLink } from "@/components/ui/Button";
import ParallaxImage from "@/components/motion/ParallaxImage";
import Reveal, { RevealGroup, RevealItem } from "@/components/motion/Reveal";
import { images } from "@/lib/demo-data";

export default function BookCta() {
  return (
    <section className="relative overflow-hidden py-28 text-white">
      <ParallaxImage src={images.heroBaliSunset} alt="" strength={50} />
      <div className="absolute inset-0 bg-gradient-to-b from-forest/90 via-forest/80 to-forest/95" />

      <Container className="relative">
        <Reveal className="mx-auto flex max-w-2xl flex-col items-center gap-5 text-center">
          <span className="text-[12px] font-semibold uppercase tracking-[0.25em] text-gold">
            Start Planning
          </span>
          <h2 className="font-display text-4xl font-medium text-balance md:text-5xl">
            Ready to Design Your Next Journey?
          </h2>
          <p className="text-white/75 leading-relaxed">
            Tell us where you dream of going, and our travel designers will shape an itinerary
            built entirely around you.
          </p>
          <div className="mt-2 flex flex-wrap items-center justify-center gap-5">
            <ButtonLink href="/custom-trip-planner" variant="secondary" showArrow>
              Plan a Custom Trip
            </ButtonLink>
            <Link
              href="/contact"
              className="text-sm font-semibold text-white/80 underline-offset-4 transition-colors hover:text-white hover:underline"
            >
              Talk to a Travel Designer
            </Link>
          </div>
        </Reveal>

        <RevealGroup className="mt-16 grid grid-cols-1 gap-6 border-t border-white/15 pt-10 sm:grid-cols-3">
          {["Handpicked itineraries", "Concierge support throughout your trip", "Secure online booking"].map(
            (label) => (
              <RevealItem key={label} className="text-center text-xs uppercase tracking-[0.15em] text-white/60">
                {label}
              </RevealItem>
            )
          )}
        </RevealGroup>
      </Container>
    </section>
  );
}
