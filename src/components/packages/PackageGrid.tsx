import PackageCard from "./PackageCard";
import { RevealGroup, RevealItem } from "@/components/motion/Reveal";
import { TourPackage } from "@/types";

export default function PackageGrid({ pkgs }: { pkgs: TourPackage[] }) {
  if (pkgs.length === 0) {
    return (
      <p className="py-16 text-center text-charcoal/60">
        No journeys match these filters yet. Try widening your search, or share your
        requirements with our travel designers via the Custom Trip Planner.
      </p>
    );
  }

  return (
    <RevealGroup className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3" stagger={0.08}>
      {pkgs.map((pkg) => (
        <RevealItem key={pkg.slug}>
          <PackageCard pkg={pkg} />
        </RevealItem>
      ))}
    </RevealGroup>
  );
}
