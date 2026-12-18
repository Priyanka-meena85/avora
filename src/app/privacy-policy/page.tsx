import type { Metadata } from "next";
import LegalPageTemplate from "@/components/legal/LegalPageTemplate";
import { siteConfig } from "@/config/site";
import { Lock } from "lucide-react";

export const metadata: Metadata = { title: "Privacy Policy" };

export default function PrivacyPolicyPage() {
  return (
    <LegalPageTemplate
      title="Privacy Policy"
      description="How we collect, use and protect your personal information."
      icon={Lock}
    >
      <p>
        {siteConfig.name} (&ldquo;we&rdquo;, &ldquo;us&rdquo;) collects personal information you
        provide when browsing, enquiring or booking a journey, including your name, contact
        details, travel preferences and traveller information required for bookings.
      </p>
      <h2 className="font-display text-xl font-semibold text-forest">Information We Collect</h2>
      <p>
        Account details, booking and traveller information, payment references (never full card
        numbers), and usage data such as pages visited and search preferences.
      </p>
      <h2 className="font-display text-xl font-semibold text-forest">How We Use It</h2>
      <p>
        To process bookings and payments, communicate about your trip, improve our services, and
        comply with applicable tax, consumer-protection and travel regulations in India and the
        destinations we operate in.
      </p>
      <h2 className="font-display text-xl font-semibold text-forest">Your Rights</h2>
      <p>
        You may request access to, correction of, or deletion of your personal data, subject to
        legal retention requirements, by contacting {siteConfig.supportEmail}.
      </p>
    </LegalPageTemplate>
  );
}
