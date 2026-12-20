"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireStaffAction } from "@/lib/admin-guard";
import { audit } from "@/lib/audit";
import { fail, guarded, ok, type ActionResult } from "@/lib/action-result";
import { prisma } from "@/lib/prisma";

const schema = z.object({
  banner_text: z.string().trim().max(200),
  // Only same-site paths or https links: no javascript: / data: URLs.
  banner_link: z.string().trim().max(300).refine((v) => v === "" || v.startsWith("/") && !v.startsWith("//") || /^https:\/\//.test(v), "Link must start with / or https://"),
  banner_active: z.enum(["true", "false"]),
  company_address: z.string().trim().max(300),
  company_gstin: z.string().trim().max(20),
});

export async function saveSettings(_p: ActionResult | null, form: FormData): Promise<ActionResult> {
  return guarded("settings.save", async () => {
    const actor = await requireStaffAction("cms", "manage");
    const parsed = schema.safeParse({
      banner_text: form.get("banner_text") ?? "",
      banner_link: form.get("banner_link") ?? "",
      banner_active: form.get("banner_active") === "on" ? "true" : "false",
      company_address: form.get("company_address") ?? "",
      company_gstin: form.get("company_gstin") ?? "",
    });
    if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Invalid input.");
    await prisma.$transaction(Object.entries(parsed.data).map(([key, value]) => prisma.siteSetting.upsert({ where: { key }, update: { value }, create: { key, value } })));
    await audit(actor, "settings.update", "SiteSetting", null, { bannerActive: parsed.data.banner_active });
    revalidatePath("/admin/settings");
    return ok("Saved. The banner updates on the site within a minute.");
  });
}
