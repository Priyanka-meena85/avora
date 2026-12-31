import type { Metadata } from "next";
import { Suspense } from "react";
import PageHero from "@/components/ui/PageHero";
import Container from "@/components/ui/Container";
import EnquiryForm from "@/components/forms/EnquiryForm";
import { RevealGroup, RevealItem } from "@/components/motion/Reveal";
import { images } from "@/lib/demo-data";
import { getCatalog } from "@/lib/catalog";
import { formatLocation } from "@/lib/format";
import { NotebookPen, Search, CalendarCheck } from "lucide-react";

export const metadata: Metadata = {
  title: "Custom Trip Planner",
  description: "Tell us your vision and let our travel designers build a journey around it.",
};

type SearchParams = Promise<{ package?: string; adults?: string; children?: string; date?: string }>;

const STEPS = [
  {
    icon: NotebookPen,
    title: "Share Your Vision",
    description: "Tell us your destinations, dates, budget and the experiences you're after.",
  },
  {
    icon: Search,
    title: "We Shortlist Options",
    description: "A travel designer matches stays and itineraries to your preferences.",
  },
  {
    icon: CalendarCheck,
    title: "Confirm & Book",
    description: "Review the proposal, request tweaks, and lock in your journey.",
  },
];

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
        image={images.newZealand}
      />
      <section className="bg-ivory pt-16">
        <Container className="max-w-3xl">
          <RevealGroup className="grid grid-cols-1 gap-6 sm:grid-cols-3">
            {STEPS.map((step, i) => (
              <RevealItem
                key={step.title}
                className="relative rounded-2xl border border-charcoal/10 bg-white p-6"
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-forest/5 text-gold-deep">
                  <step.icon size={20} />
                </span>
                <span className="absolute right-5 top-5 font-display text-2xl text-charcoal/10">
                  0{i + 1}
                </span>
                <p className="mt-4 text-sm font-semibold text-forest">{step.title}</p>
                <p className="mt-1.5 text-sm leading-relaxed text-charcoal/70">{step.description}</p>
              </RevealItem>
            ))}
          </RevealGroup>
        </Container>
      </section>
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
  const { getPackageBySlug } = await getCatalog();
  const params = await searchParams;
  const pkg = params.package ? getPackageBySlug(params.package) : undefined;

  return (
    <EnquiryForm
      source="custom_trip_planner"
      packageSlug={pkg?.slug}
      initial={{
        destination: pkg ? formatLocation(pkg.destinationName, pkg.country) : undefined,
        travellers:
          params.adults || params.children
            ? `${params.adults ?? "2"} Adults${params.children && params.children !== "0" ? `, ${params.children} Children` : ""}`
            : undefined,
        travelDates: params.date && /^\d{4}-\d{2}-\d{2}$/.test(params.date) ? params.date : undefined,
        message: pkg ? `Enquiry regarding: ${pkg.title}` : undefined,
      }}
    />
  );
}
