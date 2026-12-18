import Link from "next/link";
import { ArrowRight } from "lucide-react";
import Container from "@/components/ui/Container";
import SectionHeading from "@/components/ui/SectionHeading";
import AnimatedAccordion from "@/components/ui/AnimatedAccordion";
import Reveal from "@/components/motion/Reveal";
import { faqs } from "@/lib/faq-data";

export default function FaqTeaser() {
  return (
    <section className="bg-white py-24">
      <Container className="max-w-3xl">
        <Reveal>
          <SectionHeading
            align="center"
            eyebrow="Good to Know"
            title="Frequently Asked Questions"
            description="Quick answers about booking, payments and planning your trip."
          />
        </Reveal>
        <Reveal className="mt-10">
          <AnimatedAccordion items={faqs.slice(0, 5)} />
        </Reveal>
        <Reveal className="mt-8 flex justify-center">
          <Link href="/faqs" className="group inline-flex items-center gap-2 text-sm font-semibold text-forest">
            View All FAQs
            <ArrowRight size={15} className="transition-transform duration-300 group-hover:translate-x-1" />
          </Link>
        </Reveal>
      </Container>
    </section>
  );
}
