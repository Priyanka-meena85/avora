import type { Metadata } from "next";
import LegalPageTemplate from "@/components/legal/LegalPageTemplate";
import { siteConfig } from "@/config/site";
import { RefreshCcw } from "lucide-react";

export const metadata: Metadata = { title: "Cancellation & Refund Policy", description: "Cancellation windows, refund amounts and timelines for your booking." };

const L = siteConfig.legal;

export default function Page() {
  return (
    <LegalPageTemplate title="Cancellation & Refund Policy" description="Cancellation windows, refund amounts and timelines for your booking." icon={RefreshCcw} updated="December 2026">
      <p>
        This policy explains how cancellations and refunds work for bookings made with {siteConfig.name}, operated by {L.companyName}. It applies to bookings made online, through our team, or from an accepted quotation.
      </p>
      <h2 className="font-display text-xl font-semibold text-forest">1. Booking and advance</h2>
      <ul className="list-disc pl-5">
        <li>A booking is created as <strong>pending</strong> and is confirmed once at least <strong>25%</strong> of the total has been received and verified.</li>
        <li>A pending booking may hold seats on a departure. We may cancel bookings on which the advance has not been paid, to release seats, after reasonable notice.</li>
      </ul>
      <h2 className="font-display text-xl font-semibold text-forest">2. Cancellation by you</h2>
      <p>
        Refunds are calculated on the amount actually received, according to how many days before the travel date we receive your written cancellation request:
      </p>
      <ul className="list-disc pl-5">
        <li><strong>30 days or more</strong> before departure: 100% refund of amounts paid, less non-refundable items in section 4.</li>
        <li><strong>15 to 29 days</strong> before departure: 50% refund.</li>
        <li><strong>14 days or fewer</strong> before departure, or no-show: no refund.</li>
      </ul>
      <p>
        Days are counted from the date of the request to the first day of travel. You can request cancellation from your account (booking page) or by emailing {siteConfig.supportEmail}. The request is reviewed by our team and the cancellation is recorded once approved.
      </p>
      <h2 className="font-display text-xl font-semibold text-forest">3. Cancellation or changes by us</h2>
      <p>
        If we cancel a departure or cannot deliver the booked services for reasons within our control, you may choose a full refund of amounts paid for the cancelled services or an alternative of equal or higher value (paying any difference). If a supplier, authority or event outside our control (see section 7) prevents the trip, we will refund what we recover from suppliers, after deducting costs already incurred and not recoverable.
      </p>
      <h2 className="font-display text-xl font-semibold text-forest">4. Non-refundable items</h2>
      <ul className="list-disc pl-5">
        <li>Visa, embassy and processing fees, and travel insurance premiums, once submitted or issued.</li>
        <li>Flight, rail, cruise and other tickets issued under fare rules that are non-refundable or partly refundable; the airline or supplier rules then apply.</li>
        <li>Payment gateway charges, where the gateway does not return them to us.</li>
        <li>Coupon, referral and promotional discounts: a refund is calculated on the price actually paid, and coupons are not exchangeable for cash.</li>
        <li>Services already used.</li>
      </ul>
      <p>
        Some packages (for example peak-season hotels, special events, cruises or group departures) carry stricter supplier terms. Where that is the case, it is stated on the package page, in your quotation or at booking, and those terms apply instead of section 2.
      </p>
      <h2 className="font-display text-xl font-semibold text-forest">5. Refund process and timing</h2>
      <ul className="list-disc pl-5">
        <li>Refunds are made to the original payment method. We cannot refund to a different account or method.</li>
        <li>Refunds above a threshold are approved by a second team member before they are processed.</li>
        <li>Once processed by us, banks and card issuers usually take <strong>5 to 7 working days</strong> to show the credit. UPI and wallet refunds are often faster.</li>
        <li>Refunds can never exceed the amount you paid. Part-payments already refunded are deducted.</li>
      </ul>
      <h2 className="font-display text-xl font-semibold text-forest">6. Changing your booking</h2>
      <p>
        Date or traveller changes are subject to availability and to the price on the new date. If the change is made inside the cancellation windows above, treat it as a cancellation and a new booking unless we agree otherwise in writing.
      </p>
      <h2 className="font-display text-xl font-semibold text-forest">7. Events outside our control</h2>
      <p>
        We are not liable for cancellation or disruption caused by natural disasters, severe weather, epidemics, war, civil unrest, strikes, government action or travel advisories, airline or supplier failure, or similar events. We will help you re-book or claim from suppliers or insurers where we can, but cannot refund money we cannot recover. We recommend travel insurance that covers cancellation and disruption.
      </p>
      <h2 className="font-display text-xl font-semibold text-forest">8. Disputes</h2>
      <p>
        If you believe a refund was calculated wrongly, write to {siteConfig.supportEmail} within 30 days with your booking number and we will review it. Unresolved disputes are handled under the Terms &amp; Conditions.
      </p>

    </LegalPageTemplate>
  );
}
