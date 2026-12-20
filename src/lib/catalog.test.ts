import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/prisma", () => ({ prisma: {} }));
vi.mock("react", async (orig) => ({ ...(await orig<typeof import("react")>()), cache: <T,>(fn: T) => fn }));

import { buildCatalog, isAllowedImageUrl } from "./catalog";
import { packages } from "./demo-data";

const first = packages[0];

describe("buildCatalog", () => {
  it("serves built-in packages when there are no rows", () => {
    expect(buildCatalog([]).packages).toHaveLength(packages.length);
  });
  it("lets a row override a built-in package's price", () => {
    const c = buildCatalog([{ slug: first.slug, data: { priceFromInr: 12345 }, hidden: false, custom: false }]);
    expect(c.getPackageBySlug(first.slug)?.priceFromInr).toBe(12345);
    expect(c.getPackageBySlug(first.slug)?.title).toBe(first.title);
  });
  it("hides a package from listings but still resolves it for existing bookings", () => {
    const c = buildCatalog([{ slug: first.slug, data: {}, hidden: true, custom: false }]);
    expect(c.packages.some((p) => p.slug === first.slug)).toBe(false);
    expect(c.getPackageBySlug(first.slug)?.title).toBe(first.title);
  });
  it("adds custom packages, and ignores stray rows that aren't flagged custom", () => {
    const data = { ...first, title: "New one" };
    expect(buildCatalog([{ slug: "new-one", data, hidden: false, custom: true }]).getPackageBySlug("new-one")?.title).toBe("New one");
    expect(buildCatalog([{ slug: "stray", data, hidden: false, custom: false }]).getPackageBySlug("stray")).toBeUndefined();
  });
});

describe("isAllowedImageUrl", () => {
  it("allows only our media library and Unsplash", () => {
    expect(isAllowedImageUrl("/api/media/abc123def456")).toBe(true);
    expect(isAllowedImageUrl("https://images.unsplash.com/photo-1?w=1600&q=80")).toBe(true);
    expect(isAllowedImageUrl("https://evil.example/x.png")).toBe(false);
    expect(isAllowedImageUrl("javascript:alert(1)")).toBe(false);
    expect(isAllowedImageUrl("//evil.example/x.png")).toBe(false);
  });
});
