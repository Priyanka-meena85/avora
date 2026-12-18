import type { Metadata } from "next";
import CategoryPageTemplate from "@/components/packages/CategoryPageTemplate";

export const metadata: Metadata = {
  title: "Family Holidays",
  description: "Itineraries paced for every generation, from toddlers to grandparents.",
};

export default function FamilyHolidaysPage() {
  return (
    <CategoryPageTemplate
      category="family"
      eyebrow="Family"
      title="Family Holidays"
      description="Itineraries paced for every generation, from toddlers to grandparents."
    />
  );
}
