import type { Metadata } from "next";
import PageHero from "@/components/ui/PageHero";
import Container from "@/components/ui/Container";
import AnimatedAccordion from "@/components/ui/AnimatedAccordion";
import HowItWorks from "@/components/sections/HowItWorks";
import { faqs } from "@/lib/faq-data";
import { images } from "@/lib/demo-data";

export const metadata: Metadata = {
  title: "FAQs",
  description: "Answers to common questions about booking, payments and policies.",
};

export default function FaqsPage() {
  return (
    <>
      <PageHero
        eyebrow="Help"
        title="Frequently Asked Questions"
        description="Quick answers about booking, payments and planning your trip."
        image={images.planningFlatlay}
      />
      <HowItWorks />
      <section className="bg-ivory py-16">
        <Container className="max-w-3xl">
          <AnimatedAccordion items={faqs} />
        </Container>
      </section>
    </>
  );
}
