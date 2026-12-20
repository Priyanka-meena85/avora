import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { requireStaffPage } from "@/lib/admin-guard";
import ActionForm from "@/components/admin/ActionForm";
import { Badge, Card, Empty, PageHeader, fmtDateTime, inputCls, labelCls } from "@/components/admin/ui";
import { createCampaign, sendCampaign } from "./actions";

export const metadata: Metadata = { title: "Email campaigns" };

export default async function CampaignsPage() {
  await requireStaffPage("marketing", "manage");
  const [campaigns, subs] = await Promise.all([prisma.campaign.findMany({ orderBy: { createdAt: "desc" }, take: 50 }), prisma.newsletterSubscriber.count()]);
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Email campaigns" description={`Sends to your ${subs} newsletter subscriber(s), up to 500 per campaign. Every email carries an unsubscribe link.`} />
      <Card title="New campaign">
        <ActionForm action={createCampaign} submitLabel="Save draft" className="grid gap-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className={labelCls}>Internal name<input name="name" required className={inputCls} /></label>
            <label className={labelCls}>Subject<input name="subject" required className={inputCls} /></label>
          </div>
          <label className={labelCls}>Message (plain text)<textarea name="body" required rows={6} className={inputCls} /></label>
        </ActionForm>
      </Card>
      {campaigns.length === 0 ? <Empty>No campaigns yet.</Empty> : (
        <Card className="p-0">
          <ul className="divide-y divide-charcoal/5 text-sm">
            {campaigns.map((c) => (
              <li key={c.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                <span><strong>{c.name}</strong> <span className="text-charcoal/50">· {c.subject} · {c.sentAt ? `sent ${fmtDateTime(c.sentAt)} to ${c.recipientCount}` : "draft"}</span></span>
                <span className="flex items-center gap-3">
                  <Badge value={c.status} />
                  {c.status === "draft" && <ActionForm action={sendCampaign} submitLabel="Send now" confirm={`Send "${c.subject}" to ${Math.min(subs, 500)} subscriber(s)? This can't be undone.`} buttonClassName="rounded-sm bg-forest px-3 py-1.5 text-xs font-semibold text-white hover:bg-forest-light"><input type="hidden" name="id" value={c.id} /></ActionForm>}
                </span>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
