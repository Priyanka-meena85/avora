import type { Metadata } from "next";
import { Suspense } from "react";
import PageHero from "@/components/ui/PageHero";
import Container from "@/components/ui/Container";
import PackageGrid from "@/components/packages/PackageGrid";
import TourFilters from "@/components/packages/TourFilters";
import SeasonalOffer from "@/components/sections/SeasonalOffer";
import { images } from "@/lib/demo-data";
import { getCatalog } from "@/lib/catalog";
import { TourPackage } from "@/types";

export const metadata: Metadata = {
  title: "Explore All Tours",
  description: "Search and browse every curated journey, domestic and international.",
};

type SearchParams = Promise<{
  q?: string;
  category?: string;
  budget?: string;
  duration?: string;
}>;

export default function ExploreToursPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <>
      <PageHero
        eyebrow="Explore"
        title="All Tours"
        description="Browse every curated journey, or use the filters below to narrow it down."
        image={images.switzerland}
      />
      <SeasonalOffer />
      <section className="bg-ivory py-16">
        <Container>
          <Suspense fallback={<GridFallback />}>
            <FilteredResults searchParams={searchParams} />
          </Suspense>
        </Container>
      </section>
    </>
  );
}

async function FilteredResults({ searchParams }: { searchParams: SearchParams }) {
  const { packages } = await getCatalog();
  const params = await searchParams;
  const filtered = filterPackages(packages, params);

  return (
    <>
      <TourFilters defaults={params} />
      <p className="mb-8 text-sm text-charcoal/70">
        Showing {filtered.length} {filtered.length === 1 ? "journey" : "journeys"}
        {params.q ? ` for "${params.q}"` : ""}
      </p>
      <PackageGrid pkgs={filtered} />
    </>
  );
}

function filterPackages(
  pkgs: TourPackage[],
  params: { q?: string; category?: string; budget?: string; duration?: string }
) {
  let result = pkgs;

  if (params.q) {
    const q = params.q.toLowerCase();
    result = result.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.destinationName.toLowerCase().includes(q) ||
        p.country.toLowerCase().includes(q)
    );
  }

  if (params.category) {
    result = result.filter((p) => p.category === params.category);
  }

  if (params.budget) {
    const [min, max] = params.budget.split("-").map(Number);
    if (!Number.isNaN(min) && !Number.isNaN(max)) {
      result = result.filter((p) => p.priceFromInr >= min && p.priceFromInr <= max);
    }
  }

  if (params.duration) {
    const [min, max] = params.duration.split("-").map(Number);
    if (!Number.isNaN(min) && !Number.isNaN(max)) {
      result = result.filter((p) => p.durationDays >= min && p.durationDays <= max);
    }
  }

  return result;
}

function GridFallback() {
  return (
    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="aspect-[4/3] animate-pulse rounded-sm bg-charcoal/5" />
      ))}
    </div>
  );
}
