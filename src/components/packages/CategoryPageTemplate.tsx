import PageHero from "@/components/ui/PageHero";
import Container from "@/components/ui/Container";
import PackageGrid from "./PackageGrid";
import { getCatalog } from "@/lib/catalog";
import { TourCategory } from "@/types";

export default async function CategoryPageTemplate({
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
  const { getPackagesByCategory } = await getCatalog();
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
