import type { Metadata } from "next";
import CategoryPageTemplate from "@/components/packages/CategoryPageTemplate";
import { images } from "@/lib/demo-data";

export const metadata: Metadata = {
  title: "International Tours",
  description: "Handpicked journeys across the world's most extraordinary destinations.",
};

export default function InternationalToursPage() {
  return (
    <CategoryPageTemplate
      category="international"
      eyebrow="Worldwide"
      title="International Tours"
      description="From Kyoto's temples to the cliffs of Santorini — the world, curated with care."
      image={images.paris}
    />
  );
}
