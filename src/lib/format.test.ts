import { describe, it, expect } from "vitest";
import { formatInrFrom, formatLocation, articleFor } from "./format";

describe("formatInrFrom", () => {
  it("formats a whole number with the ₹ symbol and no decimals", () => {
    expect(formatInrFrom(285000)).toBe("₹2,85,000");
  });

  it("uses Indian digit grouping (lakhs/crores), not thousands grouping", () => {
    expect(formatInrFrom(1000000)).toBe("₹10,00,000");
  });

  it("rounds/truncates to whole rupees with no fractional part", () => {
    const result = formatInrFrom(46000);
    expect(result).not.toContain(".");
  });

  it("formats zero without throwing", () => {
    expect(formatInrFrom(0)).toBe("₹0");
  });
});

describe("formatLocation", () => {
  it("collapses to one name when the destination name equals the country", () => {
    expect(formatLocation("Switzerland", "Switzerland")).toBe("Switzerland");
    expect(formatLocation("Maldives", "Maldives")).toBe("Maldives");
  });

  it("shows both when name and country differ", () => {
    expect(formatLocation("Santorini", "Greece")).toBe("Santorini, Greece");
  });
});

describe("articleFor", () => {
  it("uses 'An' before numbers that start with a vowel sound", () => {
    expect(articleFor(8)).toBe("An");
    expect(articleFor(11)).toBe("An");
    expect(articleFor(18)).toBe("An");
    expect(articleFor(80)).toBe("An");
  });

  it("uses 'A' before numbers that don't, including one", () => {
    expect(articleFor(1)).toBe("A");
    expect(articleFor(7)).toBe("A");
    expect(articleFor(10)).toBe("A");
    expect(articleFor(21)).toBe("A");
  });
});
