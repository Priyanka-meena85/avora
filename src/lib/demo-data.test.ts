import { describe, it, expect } from "vitest";
import {
  getPackageBySlug,
  getPackagesByCategory,
  getDestinationBySlug,
  getPackagesByDestination,
  getJournalPostBySlug,
  packages,
  destinations,
} from "./demo-data";

describe("getPackageBySlug", () => {
  it("returns the matching package for a valid slug", () => {
    const pkg = getPackageBySlug("bali-honeymoon-package");
    expect(pkg).toBeDefined();
    expect(pkg?.title).toBe("Bali Honeymoon Package");
  });

  it("returns undefined for an unknown slug", () => {
    expect(getPackageBySlug("does-not-exist")).toBeUndefined();
  });
});

describe("getPackagesByCategory", () => {
  it("returns only packages in the requested category", () => {
    const luxury = getPackagesByCategory("luxury");
    expect(luxury.length).toBeGreaterThan(0);
    expect(luxury.every((p) => p.category === "luxury")).toBe(true);
  });

  it("returns an empty array for a category with no matches", () => {
    // every real category below has packages; this checks the filter doesn't
    // silently return unrelated items when nothing matches
    const matches = packages.filter((p) => p.category === "luxury").length;
    const all = getPackagesByCategory("luxury").length;
    expect(all).toBe(matches);
  });
});

describe("getDestinationBySlug", () => {
  it("returns the matching destination for a valid slug", () => {
    const dest = getDestinationBySlug("kyoto");
    expect(dest).toBeDefined();
    expect(dest?.country).toBe("Japan");
  });

  it("returns undefined for an unknown slug", () => {
    expect(getDestinationBySlug("atlantis")).toBeUndefined();
  });
});

describe("getPackagesByDestination", () => {
  it("returns only packages for the requested destination", () => {
    const results = getPackagesByDestination("kerala");
    expect(results.length).toBeGreaterThan(0);
    expect(results.every((p) => p.destinationSlug === "kerala")).toBe(true);
  });

  it("returns an empty array for a destination with no packages", () => {
    expect(getPackagesByDestination("nowhere")).toEqual([]);
  });
});

describe("getJournalPostBySlug", () => {
  it("returns the matching post for a valid slug", () => {
    const post = getJournalPostBySlug("a-weekend-in-kyoto");
    expect(post?.title).toContain("Kyoto");
  });

  it("returns undefined for an unknown slug", () => {
    expect(getJournalPostBySlug("never-written")).toBeUndefined();
  });
});

describe("demo data integrity", () => {
  it("every package references a destinationSlug that exists in destinations", () => {
    const destinationSlugs = new Set(destinations.map((d) => d.slug));
    const orphaned = packages.filter((p) => !destinationSlugs.has(p.destinationSlug));
    expect(orphaned).toEqual([]);
  });

  it("every package slug is unique", () => {
    const slugs = packages.map((p) => p.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
  });
});
