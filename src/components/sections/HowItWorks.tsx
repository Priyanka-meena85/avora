import Container from "@/components/ui/Container";
import SectionHeading from "@/components/ui/SectionHeading";
import PathConnector from "@/components/motion/PathConnector";
import Reveal, { RevealGroup, RevealItem } from "@/components/motion/Reveal";
import { howItWorksSteps } from "@/lib/demo-data";

export default function HowItWorks() {
  return (
    <section className="bg-ivory py-24">
      <Container>
        <Reveal>
          <SectionHeading
            align="center"
            eyebrow="How It Works"
            title="Planning Your Journey Is Simple"
          />
        </Reveal>
        <RevealGroup className="relative mt-16 grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-4">
          <PathConnector />
          {howItWorksSteps.map((step, i) => (
            <RevealItem key={step.title} className="relative flex flex-col items-center gap-4 text-center">
              <span className="font-display bg-ivory px-3 text-5xl font-medium text-gold-deep">
                {String(i + 1).padStart(2, "0")}
              </span>
              <h3 className="font-display text-xl font-semibold text-forest">{step.title}</h3>
              <p className="text-sm text-charcoal/70 leading-relaxed">{step.description}</p>
            </RevealItem>
          ))}
        </RevealGroup>
      </Container>
    </section>
  );
}
