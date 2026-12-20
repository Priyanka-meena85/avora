import { Suspense } from "react";
import Hero from "@/components/hero/Hero";
import VerifyEmailNotice from "@/components/ui/VerifyEmailNotice";
import TrendingDestinations from "@/components/sections/TrendingDestinations";
import CategoryShowcase from "@/components/sections/CategoryShowcase";
import SeasonalOffer from "@/components/sections/SeasonalOffer";
import WhyChooseUs from "@/components/sections/WhyChooseUs";
import HowItWorks from "@/components/sections/HowItWorks";
import Testimonials from "@/components/sections/Testimonials";
import FaqTeaser from "@/components/sections/FaqTeaser";
import TravelJournal from "@/components/sections/TravelJournal";
import BookCta from "@/components/sections/BookCta";
import { getCatalog } from "@/lib/catalog";

export const revalidate = 300;

export default async function Home() {
  const { packages } = await getCatalog();
  const featured = packages.filter((p) => p.featured).slice(0, 4);
  const domestic = packages.filter((p) => p.category === "domestic").slice(0, 4);
  const international = packages.filter((p) => p.category === "international").slice(0, 4);
  const luxury = packages.filter((p) => p.category === "luxury").slice(0, 4);
  const honeymoon = packages.filter((p) => p.category === "honeymoon").slice(0, 4);
  const family = packages.filter((p) => p.category === "family").slice(0, 4);

  return (
    <>
      <Suspense fallback={null}>
        <VerifyEmailNotice />
      </Suspense>
      <Hero />
      <TrendingDestinations />
      <CategoryShowcase
        eyebrow="Featured"
        title="Signature Journeys"
        description="A curated edit of our most distinctive itineraries this season."
        pkgs={featured}
        viewAllHref="/explore-tours"
      />
      <CategoryShowcase
        eyebrow="Domestic"
        title="Holidays Across India"
        description="Royal forts, backwaters and hill stations — India's best, curated."
        pkgs={domestic}
        viewAllHref="/domestic-tours"
        tint="sage"
      />
      <CategoryShowcase
        eyebrow="International"
        title="Journeys Beyond Borders"
        description="From Kyoto's temples to the cliffs of Santorini — the world, curated."
        pkgs={international}
        viewAllHref="/international-tours"
      />
      <CategoryShowcase
        eyebrow="Luxury"
        title="Exclusive Luxury Experiences"
        description="Private villas, rare access and uncompromising service."
        pkgs={luxury}
        viewAllHref="/luxury-holidays"
        tint="sage"
      />
      <SeasonalOffer />
      <CategoryShowcase
        eyebrow="Honeymoon"
        title="Honeymoon Collections"
        description="Romantic escapes designed for two."
        pkgs={honeymoon}
        viewAllHref="/honeymoon-packages"
      />
      <CategoryShowcase
        eyebrow="Family"
        title="Family Travel, Made Easy"
        description="Itineraries paced for every generation, from toddlers to grandparents."
        pkgs={family}
        viewAllHref="/family-holidays"
        tint="sage"
      />
      <WhyChooseUs />
      <HowItWorks />
      <Testimonials />
      <FaqTeaser />
      <TravelJournal />
      <BookCta />
    </>
  );
}
