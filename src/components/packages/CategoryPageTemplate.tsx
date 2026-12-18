import PageHero from "@/components/ui/PageHero";
import Container from "@/components/ui/Container";
import PackageGrid from "./PackageGrid";
import { getPackagesByCategory } from "@/lib/demo-data";
import { TourCategory } from "@/types";

export default function CategoryPageTemplate({
  category,
  eyebrow,
  title,
  description,
  image,
}: {
  category: TourCategory;
  eyebrow: string;
  title: string;
  description: string;
  image: string;
}) {
  const pkgs = getPackagesByCategory(category);

  return (
    <>
      <PageHero eyebrow={eyebrow} title={title} description={description} image={image} />
      <section className="bg-ivory py-16">
        <Container>
          <PackageGrid pkgs={pkgs} />
        </Container>
      </section>
    </>
  );
}
