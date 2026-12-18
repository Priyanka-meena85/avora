import type { Metadata } from "next";
import LegalPageTemplate from "@/components/legal/LegalPageTemplate";
import { siteConfig } from "@/config/site";
import { Scale } from "lucide-react";

export const metadata: Metadata = { title: "Terms & Conditions" };

export default function TermsPage() {
  return (
    <LegalPageTemplate
      title="Terms & Conditions"
      description="The terms that govern your use of our site and bookings."
      icon={Scale}
    >
      <p>
        These terms govern your use of {siteConfig.name} and any bookings made through it. By
        using this site or booking a journey, you agree to these terms.
      </p>
      <h2 className="font-display text-xl font-semibold text-forest">Bookings</h2>
      <p>
        A booking is confirmed only once payment is verified and a booking reference is issued.
        Prices shown are indicative until confirmed at checkout and are subject to availability.
      </p>
      <h2 className="font-display text-xl font-semibold text-forest">Traveller Responsibilities</h2>
      <p>
        Travellers are responsible for valid travel documents, visas, and complying with the laws
        of destination countries. We are not liable for denied entry due to incomplete documentation.
      </p>
      <h2 className="font-display text-xl font-semibold text-forest">Liability</h2>
      <p>
        We act as an agent connecting travellers with accommodation, transport and experience
        providers, and our liability is limited as set out in the final, legally reviewed version
        of these terms.
      </p>
    </LegalPageTemplate>
  );
}
