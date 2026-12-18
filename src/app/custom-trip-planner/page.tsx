import type { Metadata } from "next";
import { Suspense } from "react";
import PageHero from "@/components/ui/PageHero";
import Container from "@/components/ui/Container";
import EnquiryForm from "@/components/forms/EnquiryForm";
import { getPackageBySlug } from "@/lib/demo-data";

export const metadata: Metadata = {
  title: "Custom Trip Planner",
  description: "Tell us your vision and let our travel designers build a journey around it.",
};

type SearchParams = Promise<{ package?: string; adults?: string; children?: string }>;

export default function CustomTripPlannerPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  return (
    <>
      <PageHero
        eyebrow="Custom Trip Planner"
        title="Design Your Own Journey"
        description="Share your preferences and our travel designers will shortlist itineraries, stays and experiences matched to you."
      />
      <section className="bg-ivory py-16">
        <Container className="max-w-3xl">
          <Suspense>
            <PrefilledForm searchParams={searchParams} />
          </Suspense>
        </Container>
      </section>
    </>
  );
}

async function PrefilledForm({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const pkg = params.package ? getPackageBySlug(params.package) : undefined;

  return (
    <EnquiryForm
      initial={{
        destination: pkg ? `${pkg.destinationName}, ${pkg.country}` : undefined,
        travellers:
          params.adults || params.children
            ? `${params.adults ?? "2"} Adults${params.children && params.children !== "0" ? `, ${params.children} Children` : ""}`
            : undefined,
        message: pkg ? `Enquiry regarding: ${pkg.title}` : undefined,
      }}
    />
  );
}
