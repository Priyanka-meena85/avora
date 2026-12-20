import type { Metadata } from "next";
import LegalPageTemplate from "@/components/legal/LegalPageTemplate";
import { siteConfig } from "@/config/site";
import { Cookie } from "lucide-react";

export const metadata: Metadata = { title: "Cookie Policy", description: "The cookies and similar technologies this website uses, and your choices." };


export default function Page() {
  return (
    <LegalPageTemplate title="Cookie Policy" description="The cookies and similar technologies this website uses, and your choices." icon={Cookie} updated="December 2026">
      <p>
        This policy explains the cookies and similar technologies ({siteConfig.name}) uses. You can change your choice at any time by clearing your browser storage for this site, which shows the cookie notice again.
      </p>
      <h2 className="font-display text-xl font-semibold text-forest">1. Strictly necessary</h2>
      <p>
        These make the site work and do not need consent: your sign-in session cookie (HttpOnly and secure), the staff two-factor check cookie, and security tokens.
      </p>
      <h2 className="font-display text-xl font-semibold text-forest">2. Preferences (stored in your browser)</h2>
      <ul className="list-disc pl-5">
        <li>Your cookie choice (<code>avora-cookie-consent</code>).</li>
        <li>Your chosen currency.</li>
        <li>A referral code, if you arrived through a friend&rsquo;s referral link (<code>avora-ref</code>), so it can be applied if you book.</li>
        <li>Whether you dismissed the announcement banner (for the current visit only).</li>
      </ul>
      <h2 className="font-display text-xl font-semibold text-forest">3. Analytics</h2>
      <ul className="list-disc pl-5">
        <li><strong>Vercel Analytics and Speed Insights</strong> measure page views and performance without cross-site tracking or advertising profiles.</li>
        <li><strong>Microsoft Clarity</strong> (heatmaps and session replays, if enabled by us) loads only after you accept cookies. It masks sensitive input and does not record what you type in forms.</li>
      </ul>
      <h2 className="font-display text-xl font-semibold text-forest">4. Third-party content</h2>
      <p>
        Embedded Google Maps and the Razorpay payment window may set their own cookies when they load. See their policies for details.
      </p>
      <h2 className="font-display text-xl font-semibold text-forest">5. Managing cookies</h2>
      <p>
        You can block or delete cookies in your browser settings, but parts of the site (signing in, booking, paying) will not work without the necessary ones. For questions, contact {siteConfig.supportEmail}.
      </p>

    </LegalPageTemplate>
  );
}
