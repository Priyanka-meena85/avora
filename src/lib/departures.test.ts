import { describe, expect, it } from "vitest";
import { datesForWeekdays, isIsoDate } from "./departures";

describe("departures helpers", () => {
  it("validates ISO dates", () => {
    expect(isIsoDate("2027-02-28")).toBe(true);
    expect(isIsoDate("2027-02-30")).toBe(false);
    expect(isIsoDate("28/02/2027")).toBe(false);
  });

  it("lists matching weekdays in a range", () => {
    // 2027-01-04 is a Monday
    expect(datesForWeekdays("2027-01-01", "2027-01-15", [1])).toEqual([
      "2027-01-04",
      "2027-01-11",
    ]);
    expect(datesForWeekdays("2027-01-01", "2027-01-03", [0, 6])).toEqual([
      "2027-01-02",
      "2027-01-03",
    ]);
  });
});
