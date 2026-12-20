import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireStaffPage } from "@/lib/admin-guard";
import ActionForm from "@/components/admin/ActionForm";
import { Card, Empty, PageHeader, fmtDateTime } from "@/components/admin/ui";
import { markAllRead } from "./actions";

export const metadata: Metadata = { title: "Notifications" };

export default async function NotificationsPage() {
  const staff = await requireStaffPage("notifications", "view");
  const items = await prisma.notification.findMany({ where: { userId: staff.id }, orderBy: { createdAt: "desc" }, take: 100 });
  const unread = items.filter((i) => !i.readAt).length;
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Notifications" description={unread ? `${unread} unread` : "You're all caught up."} actions={unread > 0 ? <ActionForm action={markAllRead} submitLabel="Mark all read" buttonClassName="rounded-sm border border-forest px-4 py-2 text-sm font-medium text-forest hover:bg-forest hover:text-white"><span /></ActionForm> : undefined} />
      {items.length === 0 ? <Empty>Nothing yet. Alerts for new enquiries, overdue follow-ups, upcoming trips and visa expiries appear here.</Empty> : (
        <Card className="p-0">
          <ul className="divide-y divide-charcoal/5 text-sm">
            {items.map((n) => (
              <li key={n.id} className={`flex items-center justify-between gap-3 px-4 py-3 ${n.readAt ? "text-charcoal/50" : "font-medium"}`}>
                <span>{n.href ? <Link href={n.href} className="hover:underline">{n.message}</Link> : n.message}</span>
                <span className="shrink-0 text-xs text-charcoal/50">{fmtDateTime(n.createdAt)}</span>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
