import type { Metadata } from "next";
import LegalPageTemplate from "@/components/legal/LegalPageTemplate";
import { siteConfig } from "@/config/site";
import { Lock } from "lucide-react";

export const metadata: Metadata = { title: "Privacy Policy", description: "How we collect, use, share and protect your personal information." };

const L = siteConfig.legal;

export default function Page() {
  return (
    <LegalPageTemplate title="Privacy Policy" description="How we collect, use, share and protect your personal information." icon={Lock} updated="December 2026">
      <p>
        {L.companyName} (&ldquo;we&rdquo;, &ldquo;us&rdquo;) operates {siteConfig.name}. This policy explains what personal data we collect, why, who receives it, and your rights. We handle data in line with applicable Indian law, including the Digital Personal Data Protection Act, 2023, and, where it applies to you, the GDPR.
      </p>
      <h2 className="font-display text-xl font-semibold text-forest">1. What we collect</h2>
      <ul className="list-disc pl-5">
        <li><strong>Account data:</strong> name, email, password (stored only as a one-way hash), verification status.</li>
        <li><strong>Enquiries and bookings:</strong> contact details, travel preferences, dates, travellers, notes, quotations, payments and invoices.</li>
        <li><strong>Traveller documents:</strong> passenger names, ages and passport numbers you provide, and visa documents (passport scans, photographs) you or our team upload.</li>
        <li><strong>Payment data:</strong> payments are processed by Razorpay; we receive the payment status, amount and reference, not your full card number.</li>
        <li><strong>Newsletter:</strong> your email address.</li>
        <li><strong>Staff data:</strong> for our employees, attendance and salary records.</li>
        <li><strong>Technical data:</strong> IP address (used for security and rate limiting), device and browser data, and pages visited, via the cookies described in our Cookie Policy.</li>
      </ul>
      <h2 className="font-display text-xl font-semibold text-forest">2. Why we use it (purposes)</h2>
      <ul className="list-disc pl-5">
        <li>To create and manage your account and bookings, take payments, issue invoices and provide customer support.</li>
        <li>To arrange your trip, including sharing the necessary details with hotels, airlines, transport operators, visa and insurance providers.</li>
        <li>To send service messages (confirmations, receipts, reminders, visa alerts) by email and, where you have given a number, WhatsApp.</li>
        <li>To send marketing emails if you subscribed. Every email has an unsubscribe link.</li>
        <li>To keep the service secure, prevent fraud and meet legal, tax and accounting obligations.</li>
        <li>To understand and improve the website (analytics, and heatmaps only if you accept cookies).</li>
      </ul>
      <h2 className="font-display text-xl font-semibold text-forest">3. Who we share it with</h2>
      <p>
        We do not sell personal data. We share it only with: suppliers who deliver your trip; payment processor Razorpay; email delivery (Resend) and messaging (WhatsApp Business Platform) providers; hosting and database providers (Vercel and our database host); analytics providers (Vercel Analytics, and Microsoft Clarity if you accept cookies); our professional advisers; and authorities where the law requires. These providers process data on our instructions, and some may be located outside India, in which case we rely on appropriate safeguards.
      </p>
      <h2 className="font-display text-xl font-semibold text-forest">4. How long we keep it</h2>
      <ul className="list-disc pl-5">
        <li>Account and booking records: while your account is active and for up to 8 years afterwards for tax and accounting law.</li>
        <li>Visa and passport documents: only as long as needed to complete the application and for a short period afterwards; ask us to delete them sooner.</li>
        <li>Enquiries that never became a booking: up to 24 months.</li>
        <li>Newsletter: until you unsubscribe.</li>
        <li>Security logs: up to 12 months.</li>
      </ul>
      <h2 className="font-display text-xl font-semibold text-forest">5. How we protect it</h2>
      <p>
        Encrypted connections (HTTPS), hashed passwords, role-based access for staff with optional two-factor authentication, private storage for traveller documents with access logging, rate limiting and signature checks on payments. No system is perfectly secure; if a breach affects you we will notify you and the authorities as the law requires.
      </p>
      <h2 className="font-display text-xl font-semibold text-forest">6. Your rights</h2>
      <p>
        You can ask to access, correct, update or delete your data, withdraw consent (for example for marketing), request a copy, and nominate someone to exercise your rights. Many details can be changed in your account. For anything else, email {siteConfig.supportEmail}; we will respond within 30 days. Some data must be kept to meet legal obligations. If you are unhappy with our response you may complain to the Data Protection Board of India or your local authority.
      </p>
      <h2 className="font-display text-xl font-semibold text-forest">7. Children</h2>
      <p>
        Our website is not directed at children. We collect children&rsquo;s names and ages only as travellers on a booking made by a parent or guardian.
      </p>
      <h2 className="font-display text-xl font-semibold text-forest">8. Grievance officer</h2>
      <p>
        Grievance Officer: {L.grievanceOfficer}, {L.companyName}, {L.registeredAddress}. Email: {siteConfig.supportEmail}.
      </p>
      <h2 className="font-display text-xl font-semibold text-forest">9. Changes</h2>
      <p>
        We will post changes here and, if they are significant, tell you by email.
      </p>

    </LegalPageTemplate>
  );
}
