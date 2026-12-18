import type { Metadata } from "next";
import CategoryPageTemplate from "@/components/packages/CategoryPageTemplate";
import { images } from "@/lib/demo-data";

export const metadata: Metadata = {
  title: "Group Tours",
  description: "Small-group departures for travellers who prefer good company along the way.",
};

export default function GroupToursPage() {
  return (
    <CategoryPageTemplate
      category="group"
      eyebrow="Group Tours"
      title="Group Tours"
      description="Small-group departures, shared experiences, and the ease of travelling with good company."
      image={images.halongBay}
    />
  );
}
