import Container from "@/components/ui/Container";
import SectionHeading from "@/components/ui/SectionHeading";
import PackageCard from "@/components/packages/PackageCard";
import { ButtonLink } from "@/components/ui/Button";
import Reveal, { RevealGroup, RevealItem } from "@/components/motion/Reveal";
import { TourPackage } from "@/types";

export default function CategoryShowcase({
  eyebrow,
  title,
  description,
  pkgs,
  viewAllHref,
  tint = "ivory",
}: {
  eyebrow: string;
  title: string;
  description?: string;
  pkgs: TourPackage[];
  viewAllHref: string;
  tint?: "ivory" | "sage";
}) {
  return (
    <section className={`py-24 ${tint === "sage" ? "bg-sage/40" : "bg-ivory"}`}>
      <Container>
        <div className="flex flex-col gap-10">
          <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-end">
            <Reveal>
              <SectionHeading eyebrow={eyebrow} title={title} description={description} />
            </Reveal>
            <Reveal delay={0.15}>
              <ButtonLink href={viewAllHref} variant="ghost" showArrow>
                View All
              </ButtonLink>
            </Reveal>
          </div>

          <RevealGroup className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {pkgs.map((pkg) => (
              <RevealItem key={pkg.slug}>
                <PackageCard pkg={pkg} />
              </RevealItem>
            ))}
          </RevealGroup>
        </div>
      </Container>
    </section>
  );
}
