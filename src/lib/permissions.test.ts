import { describe, expect, it } from "vitest";
import { can, isStaff } from "./permissions";

describe("permissions", () => {
  it("denies customers and unknown roles everything", () => {
    expect(can("customer", "dashboard")).toBe(false);
    expect(can("hacker", "leads")).toBe(false);
    expect(can("__proto__", "leads")).toBe(false);
    expect(can(undefined, "leads")).toBe(false);
    expect(isStaff("customer")).toBe(false);
  });
  it("separates view from manage", () => {
    expect(can("sales", "leads", "manage")).toBe(true);
    expect(can("accountant", "leads", "manage")).toBe(false);
    expect(can("accountant", "leads", "view")).toBe(true);
  });
  it("restricts team and audit to super admin", () => {
    expect(can("sales", "team")).toBe(false);
    expect(can("tour_manager", "audit")).toBe(false);
    expect(can("super_admin", "team", "manage")).toBe(true);
  });
  it("follows the spec matrix for finance and operations", () => {
    expect(can("sales", "payments", "manage")).toBe(false);
    expect(can("sales", "payments", "view")).toBe(true);
    expect(can("accountant", "payments", "manage")).toBe(true);
    expect(can("accountant", "bookings", "manage")).toBe(false);
    expect(can("accountant", "trips")).toBe(false);
    expect(can("tour_manager", "trips", "manage")).toBe(true);
    expect(can("tour_manager", "expenses")).toBe(false);
    expect(can("sales", "expenses")).toBe(false);
  });
  it("keeps HR, CMS and salary data super-admin only", () => {
    for (const role of ["sales", "accountant", "tour_manager"]) {
      expect(can(role, "employees")).toBe(false);
      expect(can(role, "cms")).toBe(false);
    }
    expect(can("super_admin", "employees", "manage")).toBe(true);
    expect(can("sales", "marketing", "manage")).toBe(true);
    expect(can("accountant", "marketing")).toBe(false);
    expect(can("tour_manager", "resources", "manage")).toBe(true);
    expect(can("accountant", "visa")).toBe(false);
  });
});
