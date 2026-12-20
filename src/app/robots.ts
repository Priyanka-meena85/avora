import type { MetadataRoute } from "next";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://example.com";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        // Public website images and llms.txt stay crawlable; private areas and the rest of /api are not.
        allow: ["/", "/api/media/", "/llms.txt"],
        disallow: ["/api/", "/admin", "/account", "/staff-2fa", "/unsubscribe"],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
