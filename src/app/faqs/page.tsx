import type { Metadata } from "next";
import PageHero from "@/components/ui/PageHero";
import Container from "@/components/ui/Container";
import AnimatedAccordion from "@/components/ui/AnimatedAccordion";
import { faqs } from "@/lib/faq-data";

export const metadata: Metadata = {
  title: "FAQs",
  description: "Answers to common questions about booking, payments and policies.",
};

export default function FaqsPage() {
  return (
    <>
      <PageHero eyebrow="Help" title="Frequently Asked Questions" />
      <section className="bg-ivory py-16">
        <Container className="max-w-3xl">
          <AnimatedAccordion items={faqs} />
        </Container>
      </section>
    </>
  );
}
