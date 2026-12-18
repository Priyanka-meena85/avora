import Container from "@/components/ui/Container";
import SectionHeading from "@/components/ui/SectionHeading";
import { Star } from "lucide-react";
import Reveal, { RevealGroup, RevealItem } from "@/components/motion/Reveal";
import { testimonials } from "@/lib/demo-data";

export default function Testimonials() {
  return (
    <section className="bg-sage/40 py-24">
      <Container>
        <Reveal>
          <SectionHeading
            align="center"
            eyebrow="Traveller Stories"
            title="What It Feels Like to Travel With Us"
          />
        </Reveal>
        <RevealGroup className="mt-14 grid grid-cols-1 gap-6 md:grid-cols-3">
          {testimonials.map((t) => (
            <RevealItem key={t.name}>
              <figure className="flex h-full flex-col gap-5 rounded-sm bg-white p-7 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-md">
                <div className="flex gap-1">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star key={i} size={14} className="fill-gold text-gold" />
                  ))}
                </div>
                <blockquote className="text-sm leading-relaxed text-charcoal/80">
                  &ldquo;{t.quote}&rdquo;
                </blockquote>
                <figcaption className="mt-auto border-t border-charcoal/10 pt-4 text-sm">
                  <span className="block font-semibold text-forest">{t.name}</span>
                  <span className="text-xs text-charcoal/55">
                    {t.location} &middot; {t.packageTitle}
                  </span>
                </figcaption>
              </figure>
            </RevealItem>
          ))}
        </RevealGroup>
      </Container>
    </section>
  );
}
