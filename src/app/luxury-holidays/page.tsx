import type { Metadata } from "next";
import CategoryPageTemplate from "@/components/packages/CategoryPageTemplate";
import { images } from "@/lib/demo-data";

export const metadata: Metadata = {
  title: "Luxury Holidays",
  description: "Private villas, rare access and uncompromising service, around the world.",
};

export default function LuxuryHolidaysPage() {
  return (
    <CategoryPageTemplate
      category="luxury"
      eyebrow="Luxury"
      title="Luxury Holidays"
      description="Exclusive stays, private experiences and service built around you."
      image={images.dubai}
    />
  );
}
