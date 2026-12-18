import Container from "@/components/ui/Container";
import { ButtonLink } from "@/components/ui/Button";
import ParallaxImage from "@/components/motion/ParallaxImage";
import Reveal from "@/components/motion/Reveal";
import { seasonalOffer } from "@/lib/demo-data";

export default function SeasonalOffer() {
  return (
    <section className="py-24">
      <Container>
        <div className="relative overflow-hidden rounded-sm">
          <div className="relative aspect-[16/7] w-full min-h-[320px]">
            <ParallaxImage src={seasonalOffer.image} alt={seasonalOffer.title} strength={40} />
            <div className="absolute inset-0 bg-gradient-to-r from-charcoal/85 via-charcoal/50 to-transparent" />
          </div>
          <div className="absolute inset-0 flex items-center">
            <Reveal className="flex max-w-lg flex-col gap-5 px-8 md:px-14">
              <span className="text-[12px] font-semibold uppercase tracking-[0.25em] text-gold">
                Seasonal Offer
              </span>
              <h3 className="font-display text-3xl font-medium text-white md:text-4xl text-balance">
                {seasonalOffer.title}
              </h3>
              <p className="text-sm text-white/80 md:text-base">{seasonalOffer.description}</p>
              <ButtonLink href={seasonalOffer.ctaHref} variant="secondary" className="w-fit" showArrow>
                {seasonalOffer.ctaLabel}
              </ButtonLink>
            </Reveal>
          </div>
        </div>
      </Container>
    </section>
  );
}
