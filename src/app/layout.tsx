import type { Metadata } from "next";
import { Cormorant_Garamond, Inter } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import SessionProvider from "@/components/auth/SessionProvider";
import CookieConsent from "@/components/layout/CookieConsent";
import WhatsAppButton from "@/components/layout/WhatsAppButton";
import SiteBanner from "@/components/layout/SiteBanner";
import RefCapture from "@/components/layout/RefCapture";
import Clarity from "@/components/layout/Clarity";
import GoogleAnalytics from "@/components/layout/Analytics";
import JsonLd from "@/components/seo/JsonLd";
import { CurrencyProvider } from "@/lib/currency";
import { siteConfig } from "@/config/site";
import "./globals.css";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://example.com";

const cormorant = Cormorant_Garamond({
  variable: "--font-cormorant",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: `${siteConfig.name} | Luxury Travel & Tour Experiences`,
    template: `%s | ${siteConfig.name}`,
  },
  description: siteConfig.description,
  applicationName: siteConfig.name,
  keywords: ["luxury travel", "tour packages", "honeymoon packages", "India tours", "international tours", "family holidays", "adventure tours", "custom trip planner", "Bali", "Switzerland", "Maldives", "Kerala", "Rajasthan"],
  alternates: { canonical: "/" },
  verification: {
    google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION,
    other: process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION ? { "msvalidate.01": process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION } : undefined,
  },
  openGraph: {
    type: "website",
    siteName: siteConfig.name,
    title: `${siteConfig.name} | ${siteConfig.tagline}`,
    description: siteConfig.description,
    url: SITE_URL,
  },
  twitter: {
    card: "summary_large_image",
    title: `${siteConfig.name} | ${siteConfig.tagline}`,
    description: siteConfig.description,
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${cormorant.variable} ${inter.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-ivory text-charcoal font-sans">
        <SessionProvider>
          <CurrencyProvider>
            <Header />
            <main className="flex-1">{children}</main>
            <Footer />
            <CookieConsent />
            <WhatsAppButton />
            <SiteBanner />
            <RefCapture />
          </CurrencyProvider>
        </SessionProvider>
        <JsonLd data={{ "@context": "https://schema.org", "@graph": [
          { "@type": "TravelAgency", "@id": `${SITE_URL}/#org`, name: siteConfig.name, url: SITE_URL, description: siteConfig.description, email: siteConfig.supportEmail, logo: `${SITE_URL}/logo-icon.png` },
          { "@type": "WebSite", "@id": `${SITE_URL}/#website`, url: SITE_URL, name: siteConfig.name, publisher: { "@id": `${SITE_URL}/#org` } },
        ] }} />
        <Clarity />
        <GoogleAnalytics />
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
