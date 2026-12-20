"use server";

import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { setStepCookie } from "@/lib/step-cookie";
import { checkRateLimit } from "@/lib/rate-limit";
import { prisma } from "@/lib/prisma";
import { decryptSecret, verifyTotp } from "@/lib/totp";

export async function verifyStaffCode(_prev: { error?: string } | null, form: FormData): Promise<{ error?: string }> {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");
  const id = session.user.id;
  if (!(await checkRateLimit(`2fa:${id}`, 10, 15 * 60 * 1000))) return { error: "Too many attempts. Try again in a few minutes." };
  const user = await prisma.user.findUnique({ where: { id }, select: { email: true, totpEnabled: true, totpSecret: true } });
  if (!user?.totpEnabled || !user.totpSecret) redirect("/admin");
  if (!verifyTotp(decryptSecret(user.totpSecret), String(form.get("code") ?? "").trim())) {
    await audit({ id, email: user.email }, "2fa.failed", "User", id);
    return { error: "That code isn't right." };
  }
  await setStepCookie(id);
  redirect("/admin");
}
