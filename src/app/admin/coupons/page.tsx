import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { requireStaffPage } from "@/lib/admin-guard";
import ActionForm from "@/components/admin/ActionForm";
import { Badge, Card, Empty, PageHeader, fmtDate, inr, inputCls, labelCls } from "@/components/admin/ui";
import { createCoupon, toggleCoupon } from "./actions";

export const metadata: Metadata = { title: "Coupons" };

export default async function CouponsPage() {
  await requireStaffPage("marketing", "manage");
  const coupons = await prisma.coupon.findMany({ orderBy: { createdAt: "desc" }, take: 200 });
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Coupons" description="Staff apply a code when creating a booking. Usage is counted atomically." />
      <Card title="New coupon">
        <ActionForm action={createCoupon} submitLabel="Create coupon" className="grid gap-3 sm:grid-cols-5">
          <label className={labelCls}>Code<input name="code" required placeholder="SUMMER10" className={inputCls} /></label>
          <label className={labelCls}>% off<input name="percentOff" type="number" min={1} max={90} className={inputCls} /></label>
          <label className={labelCls}>or ₹ off<input name="amountOff" type="number" min={1} className={inputCls} /></label>
          <label className={labelCls}>Expires<input name="expiresAt" type="date" className={inputCls} /></label>
          <label className={labelCls}>Usage limit<input name="usageLimit" type="number" min={1} className={inputCls} /></label>
        </ActionForm>
      </Card>
      {coupons.length === 0 ? <Empty>No coupons yet.</Empty> : (
        <Card className="p-0">
          <ul className="divide-y divide-charcoal/5 text-sm">
            {coupons.map((c) => (
              <li key={c.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
                <span><strong className="font-mono">{c.code}</strong> <span className="text-charcoal/60">· {c.percentOff ? `${c.percentOff}% off` : `${inr(c.amountOff ?? 0)} off`}{c.expiresAt ? ` · until ${fmtDate(c.expiresAt)}` : ""} · used {c.usedCount}{c.usageLimit ? `/${c.usageLimit}` : ""}</span></span>
                <span className="flex items-center gap-3"><Badge value={c.active ? "confirmed" : "cancelled"} /><ActionForm action={toggleCoupon} submitLabel={c.active ? "Deactivate" : "Activate"} buttonClassName="text-xs font-medium text-forest hover:underline"><input type="hidden" name="id" value={c.id} /></ActionForm></span>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
