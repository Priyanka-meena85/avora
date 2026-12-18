import type { Metadata } from "next";
import CategoryPageTemplate from "@/components/packages/CategoryPageTemplate";
import { images } from "@/lib/demo-data";

export const metadata: Metadata = {
  title: "Domestic Tours",
  description: "Curated holidays across India — royal forts, backwaters, hill stations and more.",
};

export default function DomesticToursPage() {
  return (
    <CategoryPageTemplate
      category="domestic"
      eyebrow="India"
      title="Domestic Tours"
      description="Royal forts, serene backwaters and hill stations — India's finest journeys, curated for discerning travellers."
      image={images.tajMahal}
    />
  );
}
