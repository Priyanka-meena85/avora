import type { Metadata } from "next";
import PageHero from "@/components/ui/PageHero";
import Container from "@/components/ui/Container";
import EnquiryForm from "@/components/forms/EnquiryForm";
import { siteConfig } from "@/config/site";
import { Mail, Phone } from "lucide-react";

export const metadata: Metadata = {
  title: "Contact Us",
  description: "Get in touch with our travel designers.",
};

export default function ContactPage() {
  return (
    <>
      <PageHero
        eyebrow="Get in Touch"
        title="Contact Us"
        description="Questions about a journey, an existing booking, or anything else — we're here to help."
      />
      <section className="bg-ivory py-16">
        <Container className="grid grid-cols-1 gap-14 lg:grid-cols-[1fr_1.4fr]">
          <div className="flex flex-col gap-6">
            <div className="flex items-start gap-3">
              <Mail size={18} className="mt-1 text-gold" />
              <div>
                <p className="text-sm font-semibold text-forest">Email</p>
                <p className="text-sm text-charcoal/70">{siteConfig.supportEmail}</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Phone size={18} className="mt-1 text-gold" />
              <div>
                <p className="text-sm font-semibold text-forest">Phone</p>
                <p className="text-sm text-charcoal/70">{siteConfig.supportPhone}</p>
              </div>
            </div>
          </div>
          <EnquiryForm />
        </Container>
      </section>
    </>
  );
}
