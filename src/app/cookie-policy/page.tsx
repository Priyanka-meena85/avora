import type { Metadata } from "next";
import LegalPageTemplate from "@/components/legal/LegalPageTemplate";
import { Cookie } from "lucide-react";

export const metadata: Metadata = { title: "Cookie Policy" };

export default function CookiePolicyPage() {
  return (
    <LegalPageTemplate
      title="Cookie Policy"
      description="What cookies we use and how you can control them."
      icon={Cookie}
    >
      <p>
        We use cookies to keep you signed in, remember your currency and preferences, and
        understand how the site is used so we can improve it.
      </p>
      <h2 className="font-display text-xl font-semibold text-forest">Types of Cookies</h2>
      <ul className="list-disc pl-5">
        <li>Essential — required for login, checkout and core functionality</li>
        <li>Preference — remembers currency and display settings</li>
        <li>Analytics — understands usage patterns to improve the site</li>
      </ul>
      <p>You can control cookies through your browser settings at any time.</p>
    </LegalPageTemplate>
  );
}
