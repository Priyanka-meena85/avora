import type { Metadata } from "next";
import LegalPageTemplate from "@/components/legal/LegalPageTemplate";
import { siteConfig } from "@/config/site";
import { FileText } from "lucide-react";

export const metadata: Metadata = { title: "Terms & Conditions", description: "The terms that apply to using our website and booking with us." };

const L = siteConfig.legal;

export default function Page() {
  return (
    <LegalPageTemplate title="Terms & Conditions" description="The terms that apply to using our website and booking with us." icon={FileText} updated="December 2026">
      <p>
        These terms govern your use of this website and your bookings with {siteConfig.name}, operated by {L.companyName}, {L.registeredAddress} (GSTIN {L.gstin}) (&ldquo;we&rdquo;, &ldquo;us&rdquo;). By using the site or booking, you agree to them.
      </p>
      <h2 className="font-display text-xl font-semibold text-forest">1. Who we are and what we do</h2>
      <p>
        We design and sell tour packages and travel services. For many elements (flights, hotels, transport, activities) we act as an intermediary or organiser using third-party suppliers, whose own terms also apply. Package pages describe what is included; anything not listed is not included.
      </p>
      <h2 className="font-display text-xl font-semibold text-forest">2. Accounts</h2>
      <ul className="list-disc pl-5">
        <li>You must give accurate information and keep your password confidential. You are responsible for activity on your account.</li>
        <li>You must verify your email address before booking or viewing booking details online.</li>
        <li>We may suspend accounts used fraudulently or abusively.</li>
      </ul>
      <h2 className="font-display text-xl font-semibold text-forest">3. Prices and quotations</h2>
      <ul className="list-disc pl-5">
        <li>Prices are in Indian rupees unless shown otherwise; other currencies on the site are indicative conversions only and the booking is charged in rupees.</li>
        <li>Displayed &ldquo;from&rdquo; prices are per adult and depend on the departure date and availability; children are priced as shown at booking. Taxes are included unless stated.</li>
        <li>A quotation is valid until the date shown on it and can be accepted only once. We may correct obvious pricing errors before a booking is confirmed.</li>
      </ul>
      <h2 className="font-display text-xl font-semibold text-forest">4. Booking and payment</h2>
      <ul className="list-disc pl-5">
        <li>Your booking is created as pending. It is confirmed when at least 25% of the total has been received and verified; the balance is due as notified before travel.</li>
        <li>Online payments are processed by Razorpay. We do not store your card details.</li>
        <li>If you book on behalf of other people, you confirm you have their authority to do so and that they accept these terms.</li>
      </ul>
      <h2 className="font-display text-xl font-semibold text-forest">5. Cancellation and refunds</h2>
      <p>
        See our Cancellation &amp; Refund Policy, which forms part of these terms.
      </p>
      <h2 className="font-display text-xl font-semibold text-forest">6. Traveller responsibilities</h2>
      <ul className="list-disc pl-5">
        <li>Hold valid passports (normally at least six months beyond return), visas, permits, vaccinations and insurance. Unless we have agreed in writing to arrange a visa, obtaining it is your responsibility, and visa decisions are made by the authorities, not us.</li>
        <li>Provide names exactly as on your travel documents. Changes or corrections after tickets are issued may incur supplier charges.</li>
        <li>Disclose medical conditions, mobility needs and dietary requirements before booking so we can tell you whether the trip is suitable.</li>
        <li>Follow guides&rsquo; instructions and local laws. We may remove a traveller whose behaviour endangers others, without refund.</li>
      </ul>
      <h2 className="font-display text-xl font-semibold text-forest">7. Changes to the itinerary</h2>
      <p>
        Itineraries can change because of weather, safety, supplier availability or operational reasons. We will try to offer an equivalent alternative and will tell you promptly of any significant change.
      </p>
      <h2 className="font-display text-xl font-semibold text-forest">8. Our liability</h2>
      <ul className="list-disc pl-5">
        <li>We will use reasonable care and skill in arranging your trip. We are responsible for the services we agree to provide ourselves.</li>
        <li>We are not responsible for the acts or omissions of independent suppliers where we have used reasonable care in selecting them, for events outside our control, or for loss of valuables or personal items.</li>
        <li>Subject to the law, our total liability to you for any claim relating to a booking is limited to the amount you paid us for that booking. Nothing limits liability that cannot be limited by law, including for death or personal injury caused by our negligence or for fraud.</li>
      </ul>
      <h2 className="font-display text-xl font-semibold text-forest">9. Coupons, offers and referrals</h2>
      <ul className="list-disc pl-5">
        <li>Coupons are single-account promotional discounts with an expiry date and usage limit, cannot be combined with a quotation price, and have no cash value.</li>
        <li>The referral offer applies to a friend&rsquo;s first booking only, never to your own code, and the referrer&rsquo;s reward is issued only after that booking is confirmed. We may withdraw offers and cancel rewards obtained by abuse or fraud.</li>
      </ul>
      <h2 className="font-display text-xl font-semibold text-forest">10. Using the website</h2>
      <p>
        You must not misuse the site: no scraping that burdens the service, no attempts to gain unauthorised access, probe or disrupt it, and no uploading of unlawful or malicious files. Content and branding on this site belong to us or our licensors and may not be reused without permission. Customer reviews you submit give us a licence to display them.
      </p>
      <h2 className="font-display text-xl font-semibold text-forest">11. Privacy</h2>
      <p>
        How we handle personal data is described in our Privacy Policy.
      </p>
      <h2 className="font-display text-xl font-semibold text-forest">12. Complaints</h2>
      <p>
        Tell us as soon as possible during the trip so we can fix the problem on the spot. Afterwards, write to {siteConfig.supportEmail} within 30 days of your return and we will respond within 15 days.
      </p>
      <h2 className="font-display text-xl font-semibold text-forest">13. Governing law</h2>
      <p>
        These terms are governed by the laws of India. Subject to any mandatory consumer rights, the courts at {L.jurisdictionCity} have exclusive jurisdiction.
      </p>
      <h2 className="font-display text-xl font-semibold text-forest">14. Changes to these terms</h2>
      <p>
        We may update these terms; the version in force when you book applies to that booking.
      </p>

    </LegalPageTemplate>
  );
}
