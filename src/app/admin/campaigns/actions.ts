"use server";

import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireStaffAction } from "@/lib/admin-guard";
import { audit } from "@/lib/audit";
import { fail, guarded, ok, type ActionResult } from "@/lib/action-result";
import { sendEmail } from "@/lib/email";
import { prisma } from "@/lib/prisma";
import { campaignHtml } from "@/lib/campaign";

const schema = z.object({
  name: z.string().trim().min(2, "Name the campaign.").max(100),
  subject: z.string().trim().min(3, "Enter a subject.").max(150),
  body: z.string().trim().min(10, "Write the message.").max(5000),
});

export async function createCampaign(_p: ActionResult | null, form: FormData): Promise<ActionResult> {
  return guarded("campaigns.create", async () => {
    const actor = await requireStaffAction("marketing", "manage");
    const parsed = schema.safeParse(Object.fromEntries(form));
    if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Invalid input.");
    const c = await prisma.campaign.create({ data: { ...parsed.data, createdById: actor.id } });
    await audit(actor, "campaign.create", "Campaign", c.id);
    revalidatePath("/admin/campaigns");
    return ok("Draft saved.");
  });
}

const SEND_CAP = 500;

export async function sendCampaign(_p: ActionResult | null, form: FormData): Promise<ActionResult> {
  return guarded("campaigns.send", async () => {
    const actor = await requireStaffAction("marketing", "manage");
    const id = String(form.get("id") ?? "");
    // Claim the draft first so a double click can never send the campaign twice.
    const claim = await prisma.campaign.updateMany({ where: { id, status: "draft" }, data: { status: "sent", sentAt: new Date() } });
    if (claim.count === 0) return fail("This campaign was already sent or doesn't exist.");
    const campaign = await prisma.campaign.findUniqueOrThrow({ where: { id } });

    const subscribers = await prisma.newsletterSubscriber.findMany({ orderBy: { createdAt: "asc" }, take: SEND_CAP });
    const site = process.env.NEXT_PUBLIC_SITE_URL ?? "";
    let sent = 0;
    for (const s of subscribers) {
      const token = s.unsubscribeToken ?? randomBytes(24).toString("hex");
      if (!s.unsubscribeToken) await prisma.newsletterSubscriber.update({ where: { id: s.id }, data: { unsubscribeToken: token } });
      try {
        await sendEmail({ to: s.email, subject: campaign.subject, html: campaignHtml(campaign.body, `${site}/unsubscribe?token=${token}`) });
        sent++;
      } catch (error) {
        console.error("[campaign] send failed for one recipient:", error);
      }
    }
    await prisma.campaign.update({ where: { id }, data: { recipientCount: sent } });
    await audit(actor, "campaign.send", "Campaign", id, { sent, attempted: subscribers.length });
    revalidatePath("/admin/campaigns");
    return ok(`Sent to ${sent} of ${subscribers.length} subscriber(s).`);
  });
}
