import type { Metadata } from "next";
import LegalPageTemplate from "@/components/legal/LegalPageTemplate";
import { RefreshCcw } from "lucide-react";

export const metadata: Metadata = { title: "Cancellation & Refund Policy" };

export default function CancellationPolicyPage() {
  return (
    <LegalPageTemplate
      title="Cancellation & Refund Policy"
      description="Refund timelines and cancellation terms for your booking."
      icon={RefreshCcw}
    >
      <h2 className="font-display text-xl font-semibold text-forest">Standard Policy</h2>
      <ul className="list-disc pl-5">
        <li>Full refund for cancellations 30+ days before departure</li>
        <li>50% refund for cancellations 15–29 days before departure</li>
        <li>No refund for cancellations within 14 days of departure</li>
      </ul>
      <p>
        Individual packages may carry different terms where hotels, cruises or specific
        departures impose stricter supplier cancellation rules — these are shown on the package
        page and at checkout.
      </p>
      <h2 className="font-display text-xl font-semibold text-forest">Refund Processing</h2>
      <p>
        Approved refunds are returned to the original payment method. Processing times depend on
        the payment gateway and card issuer once payment integration is live.
      </p>
    </LegalPageTemplate>
  );
}
