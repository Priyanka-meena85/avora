import type { Metadata } from "next";
import Link from "next/link";
import PageHero from "@/components/ui/PageHero";
import Container from "@/components/ui/Container";
import EnquiryForm from "@/components/forms/EnquiryForm";
import { RevealGroup, RevealItem } from "@/components/motion/Reveal";
import { siteConfig } from "@/config/site";
import { images } from "@/lib/demo-data";
import { Mail, Phone, Clock, MessageCircle } from "lucide-react";

export const metadata: Metadata = {
  title: "Contact Us",
  description: "Get in touch with our travel designers.",
};

const DETAILS = [
  {
    icon: Mail,
    label: "Email",
    value: siteConfig.supportEmail,
  },
  {
    icon: Phone,
    label: "Phone",
    value: siteConfig.supportPhone,
  },
  {
    icon: Clock,
    label: "Response Time",
    value: "Within 24 hours, every day",
  },
  {
    icon: MessageCircle,
    label: "Who You'll Talk To",
    value: "A dedicated travel designer, not a call centre",
  },
];

export default function ContactPage() {
  return (
    <>
      <PageHero
        eyebrow="Get in Touch"
        title="Contact Us"
        description="Questions about a journey, an existing booking, or anything else — we're here to help."
        image={images.manali}
      />
      <section className="bg-ivory py-16">
        <Container className="grid grid-cols-1 gap-14 lg:grid-cols-[1fr_1.4fr]">
          <RevealGroup className="flex flex-col gap-8">
            {DETAILS.map((item) => (
              <RevealItem key={item.label} className="flex items-start gap-4">
                <span className="flex h-10 w-10 flex-none items-center justify-center rounded-full bg-forest/5 text-gold-deep">
                  <item.icon size={18} />
                </span>
                <div>
                  <p className="text-sm font-semibold text-forest">{item.label}</p>
                  <p className="mt-0.5 text-sm text-charcoal/70">{item.value}</p>
                </div>
              </RevealItem>
            ))}
            <RevealItem className="mt-2 rounded-2xl border border-gold/20 bg-gold/10 p-5 text-sm text-charcoal/70">
              Prefer to plan from scratch?{" "}
              <Link href="/custom-trip-planner" className="font-semibold text-forest hover:underline">
                Try our Custom Trip Planner
              </Link>{" "}
              for a fully tailored itinerary.
            </RevealItem>
          </RevealGroup>
          <EnquiryForm source="contact" />
        </Container>
      </section>
    </>
  );
}
