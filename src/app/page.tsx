import { Suspense } from "react";
import Hero from "@/components/hero/Hero";
import VerifyEmailNotice from "@/components/ui/VerifyEmailNotice";
import TrendingDestinations from "@/components/sections/TrendingDestinations";
import CategoryShowcase from "@/components/sections/CategoryShowcase";
import CategoryTiles from "@/components/sections/CategoryTiles";
import WhyChooseUs from "@/components/sections/WhyChooseUs";
import BookCta from "@/components/sections/BookCta";
import { getCatalog } from "@/lib/catalog";

export const revalidate = 300;

export default async function Home() {
  const { packages } = await getCatalog();
  const featured = packages.filter((p) => p.featured).slice(0, 4);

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
      <CategoryTiles />
      <WhyChooseUs />
      <BookCta />
    </>
  );
}
