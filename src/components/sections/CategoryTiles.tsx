import Image from "next/image";
import Link from "next/link";
import Container from "@/components/ui/Container";
import SectionHeading from "@/components/ui/SectionHeading";
import Reveal, { RevealGroup, RevealItem } from "@/components/motion/Reveal";
import { images } from "@/lib/demo-data";

const TILES = [
  { label: "Domestic Tours", href: "/domestic-tours", image: images.rajasthan },
  { label: "International Tours", href: "/international-tours", image: images.paris },
  { label: "Luxury Holidays", href: "/luxury-holidays", image: images.maldives },
  { label: "Honeymoon Packages", href: "/honeymoon-packages", image: images.santorini },
  { label: "Family Holidays", href: "/family-holidays", image: images.kerala },
  { label: "Adventure Tours", href: "/adventure-tours", image: images.dolomites },
  { label: "Group Tours", href: "/group-tours", image: images.newZealand },
];

export default function CategoryTiles() {
  return (
    <section className="bg-ivory py-24">
      <Container>
        <Reveal>
          <SectionHeading
            align="center"
            eyebrow="Browse by Type"
            title="Find Your Kind of Journey"
          />
        </Reveal>
        <RevealGroup className="mt-12 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {TILES.map((tile) => (
            <RevealItem key={tile.href}>
              <Link
                href={tile.href}
                className="group relative block aspect-[4/3] overflow-hidden rounded-sm shadow-sm transition-all duration-300 ease-out hover:-translate-y-1 hover:shadow-xl"
              >
                <Image
                  src={tile.image}
                  alt={tile.label}
                  fill
                  sizes="(min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw"
                  className="object-cover transition-transform duration-700 ease-out group-hover:scale-110"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-charcoal/75 via-charcoal/10 to-transparent" />
                <span className="absolute inset-x-0 bottom-0 p-4 font-display text-base font-semibold text-white">
                  {tile.label}
                </span>
              </Link>
            </RevealItem>
          ))}
        </RevealGroup>
      </Container>
    </section>
  );
}
