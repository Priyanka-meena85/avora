import { describe, it, expect } from "vitest";
import { formatInrFrom } from "./format";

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
