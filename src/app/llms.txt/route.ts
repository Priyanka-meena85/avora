import { getCatalog } from "@/lib/catalog";
import { siteConfig } from "@/config/site";

export const revalidate = 3600;

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://example.com";

/** llms.txt: a plain-Markdown map of the site for AI tools (a proposed convention; it does not guarantee citations). */
export async function GET() {
  const { packages, destinations } = await getCatalog();
  const lines = [
    `# ${siteConfig.name}`,
    "",
    `> ${siteConfig.description}`,
    "",
    "## Main pages",
    `- [Home](${SITE_URL}/): overview and featured journeys`,
    `- [Explore tours](${SITE_URL}/explore-tours): all tour packages`,
    `- [Destinations](${SITE_URL}/destinations): places we cover`,
    `- [Travel journal](${SITE_URL}/travel-journal): travel guides and stories`,
    `- [Custom trip planner](${SITE_URL}/custom-trip-planner): request a tailor-made itinerary`,
    `- [FAQs](${SITE_URL}/faqs)`,
    `- [Cancellation and refund policy](${SITE_URL}/cancellation-and-refund-policy)`,
    "",
    "## Destinations",
    ...destinations.map((d) => `- [${d.name}, ${d.country}](${SITE_URL}/destinations/${d.slug}): ${d.tagline}`),
    "",
    "## Tour packages",
    ...packages.map((p) => `- [${p.title}](${SITE_URL}/packages/${p.slug}): ${p.durationDays} days / ${p.durationNights} nights, ${p.destinationName}, from INR ${p.priceFromInr.toLocaleString("en-IN")} per adult`),
    "",
    "## Contact",
    `- Email: ${siteConfig.supportEmail}`,
    "",
  ];
  return new Response(lines.join("\n"), { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, s-maxage=3600" } });
}
