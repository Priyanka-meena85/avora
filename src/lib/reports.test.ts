import { describe, expect, it } from "vitest";
import { csvCell, toCsv } from "./csv";
import { lastMonths, sumByMonth } from "./reports";

describe("report helpers", () => {
  it("builds month buckets ending at the current month", () => {
    expect(lastMonths(3, new Date("2027-02-15T00:00:00Z"))).toEqual(["2026-12", "2027-01", "2027-02"]);
  });
  it("sums rows into months and ignores out-of-range rows", () => {
    const months = ["2027-01", "2027-02"];
    const rows = [
      { date: new Date("2027-01-31T23:00:00Z"), amount: 100 },
      { date: new Date("2027-02-01T00:00:00Z"), amount: 50 },
      { date: new Date("2027-02-20T00:00:00Z"), amount: 25 },
      { date: new Date("2026-12-31T00:00:00Z"), amount: 999 },
    ];
    expect(sumByMonth(rows, months)).toEqual([100, 75]);
  });
});

describe("csv", () => {
  it("quotes special characters", () => {
    expect(csvCell('a,"b"')).toBe('"a,""b"""');
    expect(csvCell(null)).toBe("");
  });
  it("neutralises formula injection", () => {
    expect(csvCell("=cmd|' /C calc'!A0")).toBe("'=cmd|' /C calc'!A0");
    expect(csvCell("-5+3")).toBe("'-5+3");
    expect(csvCell("@SUM(A1)")).toBe("'@SUM(A1)");
  });
  it("joins rows", () => {
    expect(toCsv(["a", "b"], [[1, "x"]])).toBe("a,b\r\n1,x");
  });
});
