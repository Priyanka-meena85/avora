"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { requireStaffAction, STEP_COOKIE } from "@/lib/admin-guard";
import { audit } from "@/lib/audit";
import { fail, guarded, ok, type ActionResult } from "@/lib/action-result";
import { checkRateLimit } from "@/lib/rate-limit";
import { prisma } from "@/lib/prisma";
import { setStepCookie } from "@/lib/step-cookie";
import { decryptSecret, encryptSecret, generateRecoveryCodes, generateSecret, verifyTotp } from "@/lib/totp";

/** Step 1: create a fresh secret (not active until a code from the authenticator app is confirmed). */
export async function startTwoFactor(...args: [ActionResult | null, FormData]): Promise<ActionResult> {
  void args;
  return guarded("2fa.start", async () => {
    const staff = await requireStaffAction("dashboard", "view", { allowUnenrolled: true });
    const user = await prisma.user.findUniqueOrThrow({ where: { id: staff.id }, select: { totpEnabled: true } });
    if (user.totpEnabled) return fail("Two-factor is already on.");
    await prisma.user.update({ where: { id: staff.id }, data: { totpSecret: encryptSecret(generateSecret()) } });
    revalidatePath("/admin/security");
    return ok("Secret created. Add it to your authenticator app, then enter a code.");
  });
}

export async function enableTwoFactor(_p: ActionResult | null, form: FormData): Promise<ActionResult> {
  return guarded("2fa.enable", async () => {
    const staff = await requireStaffAction("dashboard", "view", { allowUnenrolled: true });
    if (!(await checkRateLimit(`2fa:${staff.id}`, 10, 15 * 60 * 1000))) return fail("Too many attempts. Try again in a few minutes.");
    const user = await prisma.user.findUniqueOrThrow({ where: { id: staff.id }, select: { totpSecret: true, totpEnabled: true } });
    if (user.totpEnabled || !user.totpSecret) return fail("Start setup first.");
    if (!verifyTotp(decryptSecret(user.totpSecret), String(form.get("code") ?? "").trim())) return fail("That code isn't right. Check the time on your phone and try again.");
    await prisma.user.update({ where: { id: staff.id }, data: { totpEnabled: true } });
    await setStepCookie(staff.id);
    await audit(staff, "2fa.enable", "User", staff.id);
    revalidatePath("/admin/security");
    return ok("Two-factor authentication is on. Next, generate your recovery codes.");
  });
}

export async function disableTwoFactor(_p: ActionResult | null, form: FormData): Promise<ActionResult> {
  return guarded("2fa.disable", async () => {
    const staff = await requireStaffAction("dashboard", "view", { allowUnenrolled: true });
    if (!(await checkRateLimit(`2fa:${staff.id}`, 10, 15 * 60 * 1000))) return fail("Too many attempts. Try again in a few minutes.");
    const user = await prisma.user.findUniqueOrThrow({ where: { id: staff.id }, select: { totpSecret: true, totpEnabled: true } });
    if (!user.totpEnabled || !user.totpSecret) return fail("Two-factor is not on.");
    if (process.env.REQUIRE_ADMIN_2FA === "true") return fail("Two-factor is required for staff and can't be turned off.");
    if (!verifyTotp(decryptSecret(user.totpSecret), String(form.get("code") ?? "").trim())) return fail("That code isn't right.");
    await prisma.user.update({ where: { id: staff.id }, data: { totpEnabled: false, totpSecret: null, totpRecovery: [] } });
    const jar = await cookies();
    jar.delete(STEP_COOKIE);
    await audit(staff, "2fa.disable", "User", staff.id);
    revalidatePath("/admin/security");
    return ok("Two-factor authentication is off.");
  });
}

/** Replace all recovery codes with 8 fresh ones. They are shown once and only their hashes are stored. */
export async function newRecoveryCodes(_p: ActionResult | null, form: FormData): Promise<ActionResult> {
  return guarded("2fa.recovery", async () => {
    const staff = await requireStaffAction("dashboard", "view", { allowUnenrolled: true });
    if (!(await checkRateLimit(`2fa:${staff.id}`, 10, 15 * 60 * 1000))) return fail("Too many attempts. Try again in a few minutes.");
    const user = await prisma.user.findUniqueOrThrow({ where: { id: staff.id }, select: { totpSecret: true, totpEnabled: true } });
    if (!user.totpEnabled || !user.totpSecret) return fail("Turn on two-factor first.");
    if (!verifyTotp(decryptSecret(user.totpSecret), String(form.get("code") ?? "").trim())) return fail("That code isn't right.");
    const { codes, hashes } = generateRecoveryCodes();
    await prisma.user.update({ where: { id: staff.id }, data: { totpRecovery: hashes } });
    await audit(staff, "2fa.recovery_codes", "User", staff.id);
    return ok(`Save these now — they won't be shown again (each works once): ${codes.join("  ")}`);
  });
}
