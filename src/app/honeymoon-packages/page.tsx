import type { Metadata } from "next";
import CategoryPageTemplate from "@/components/packages/CategoryPageTemplate";
import { images } from "@/lib/demo-data";

export const metadata: Metadata = {
  title: "Honeymoon Packages",
  description: "Romantic escapes designed for two, from island retreats to palace suites.",
};

export default function HoneymoonPackagesPage() {
  return (
    <CategoryPageTemplate
      category="honeymoon"
      eyebrow="Honeymoon"
      title="Honeymoon Packages"
      description="Romantic escapes designed for two — private, unhurried, unforgettable."
      image={images.maldives}
    />
  );
}
