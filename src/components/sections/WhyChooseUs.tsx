import Container from "@/components/ui/Container";
import SectionHeading from "@/components/ui/SectionHeading";
import { ShieldCheck, BadgePercent, UserCheck, Lock } from "lucide-react";
import Reveal, { RevealGroup, RevealItem } from "@/components/motion/Reveal";
import { whyChooseUs } from "@/lib/demo-data";

const icons = [ShieldCheck, BadgePercent, UserCheck, Lock];

export default function WhyChooseUs() {
  return (
    <section className="bg-forest py-24 text-white">
      <Container>
        <Reveal>
          <SectionHeading
            align="center"
            dark
            eyebrow="Why Travel With Us"
            title="The Difference Is In the Details"
            description="Every journey we design is backed by craft, transparency and real support."
          />
        </Reveal>
        <RevealGroup className="mt-14 grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-4">
          {whyChooseUs.map((item, i) => {
            const Icon = icons[i];
            return (
              <RevealItem key={item.title} className="flex flex-col items-center gap-4 text-center">
                <div className="flex h-14 w-14 items-center justify-center rounded-full border border-gold/50 transition-transform duration-300 hover:scale-110 hover:border-gold">
                  <Icon size={22} className="text-gold-deep" />
                </div>
                <h3 className="font-display text-xl font-semibold">{item.title}</h3>
                <p className="text-sm text-white/70 leading-relaxed">{item.description}</p>
              </RevealItem>
            );
          })}
        </RevealGroup>
      </Container>
    </section>
  );
}
