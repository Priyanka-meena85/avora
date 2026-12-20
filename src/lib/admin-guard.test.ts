import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({ user: null as unknown, cookie: undefined as string | undefined }));
vi.mock("@/lib/auth", () => ({ auth: vi.fn(async () => ({ user: { id: "u1" } })) }));
vi.mock("@/lib/prisma", () => ({ prisma: { user: { findUnique: vi.fn(async () => state.user) } } }));
vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => (state.cookie ? { value: state.cookie } : undefined) }) }));
vi.mock("next/navigation", () => ({ redirect: (to: string) => { throw new Error(`REDIRECT:${to}`); } }));

import { getStaff, requireStaffPage } from "./admin-guard";
import { makeStepCookie } from "./totp";

const staffUser = (totpEnabled: boolean) => ({ id: "u1", email: "a@x.com", name: "A", role: "super_admin", emailVerified: new Date(), totpEnabled });

beforeAll(() => {
  process.env.AUTH_SECRET = "test-secret";
});
beforeEach(() => {
  state.cookie = undefined;
  delete process.env.REQUIRE_ADMIN_2FA;
});

describe("admin guard with two-factor", () => {
  it("lets staff without 2FA through", async () => {
    state.user = staffUser(false);
    expect(await getStaff("dashboard")).not.toBeNull();
  });
  it("blocks 2FA users until they pass the code check, and sends pages to the prompt", async () => {
    state.user = staffUser(true);
    expect(await getStaff("dashboard")).toBeNull();
    await expect(requireStaffPage("dashboard")).rejects.toThrow("REDIRECT:/staff-2fa");
  });
  it("accepts a valid step cookie, rejects one for another user", async () => {
    state.user = staffUser(true);
    state.cookie = makeStepCookie("u1");
    expect(await getStaff("dashboard")).not.toBeNull();
    state.cookie = makeStepCookie("someone-else");
    expect(await getStaff("dashboard")).toBeNull();
  });
  it("forces enrolment when REQUIRE_ADMIN_2FA is on, except on the security page", async () => {
    process.env.REQUIRE_ADMIN_2FA = "true";
    state.user = staffUser(false);
    expect(await getStaff("dashboard")).toBeNull();
    await expect(requireStaffPage("leads")).rejects.toThrow("REDIRECT:/admin/security");
    expect(await getStaff("dashboard", "view", { allowUnenrolled: true })).not.toBeNull();
  });
});
