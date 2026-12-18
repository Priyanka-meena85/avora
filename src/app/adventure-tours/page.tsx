import type { Metadata } from "next";
import CategoryPageTemplate from "@/components/packages/CategoryPageTemplate";

export const metadata: Metadata = {
  title: "Adventure Tours",
  description: "Treks, trails and expeditions for travellers who want to move.",
};

export default function AdventureToursPage() {
  return (
    <CategoryPageTemplate
      category="adventure"
      eyebrow="Adventure"
      title="Adventure Tours"
      description="Treks, trails and expeditions for travellers who want to move, not just sightsee."
    />
  );
}
