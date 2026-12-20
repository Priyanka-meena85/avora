"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireStaffAction } from "@/lib/admin-guard";
import { audit } from "@/lib/audit";
import { prisma } from "@/lib/prisma";

const schema = z.object({
  email: z.email().trim().toLowerCase(),
  role: z.enum(["customer", "sales", "accountant", "tour_manager", "super_admin"]),
});

export type TeamResult = { ok: true; message: string } | { ok: false; error: string };

export async function setRole(_prev: TeamResult | null, form: FormData): Promise<TeamResult> {
  const actor = await requireStaffAction("team", "manage");
  const parsed = schema.safeParse({ email: form.get("email"), role: form.get("role") });
  if (!parsed.success) return { ok: false, error: "Enter a valid email and role." };
  const { email, role } = parsed.data;

  if (email === actor.email.toLowerCase()) {
    return { ok: false, error: "You can't change your own role." };
  }
  const target = await prisma.user.findUnique({ where: { email } });
  if (!target) return { ok: false, error: "No account with that email. Ask them to register first." };
  if (!target.emailVerified) return { ok: false, error: "That account hasn't verified its email yet." };

  await prisma.user.update({
    where: { id: target.id },
    data: { role, isAdmin: role !== "customer" },
  });
  await audit(actor, "user.role_change", "User", target.id, { email, from: target.role, to: role });
  revalidatePath("/admin/team");
  return { ok: true, message: `${email} is now ${role.replace("_", " ")}.` };
}
