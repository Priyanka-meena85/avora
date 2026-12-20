import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireStaffPage } from "@/lib/admin-guard";
import { can } from "@/lib/permissions";
import ActionForm from "@/components/admin/ActionForm";
import { Badge, Card, Empty, PageHeader, inputCls, labelCls } from "@/components/admin/ui";
import { createVendor } from "./actions";

export const metadata: Metadata = { title: "Vendors" };

export default async function VendorsPage() {
  const staff = await requireStaffPage("vendors", "view");
  const vendors = await prisma.vendor.findMany({ where: { deletedAt: null }, orderBy: { name: "asc" }, take: 500 });
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Vendors & suppliers" description="Hotels, transport, guides and other partners." />
      {can(staff.role, "vendors", "manage") && (
        <details className="rounded-sm border border-charcoal/10 bg-white p-5">
          <summary className="cursor-pointer text-sm font-semibold text-forest">+ Add vendor</summary>
          <ActionForm action={createVendor} submitLabel="Add vendor" className="mt-4 grid gap-3 sm:grid-cols-3">
            <label className={labelCls}>Name<input name="name" required className={inputCls} /></label>
            <label className={labelCls}>Category<input name="category" required placeholder="Hotel, Transport…" className={inputCls} /></label>
            <label className={labelCls}>Contact person<input name="contactName" className={inputCls} /></label>
            <label className={labelCls}>Phone<input name="phone" className={inputCls} /></label>
            <label className={labelCls}>Email<input name="email" type="email" className={inputCls} /></label>
            <label className={labelCls}>Notes<input name="notes" className={inputCls} /></label>
          </ActionForm>
        </details>
      )}
      {vendors.length === 0 ? <Empty>No vendors yet.</Empty> : (
        <Card className="p-0">
          <ul className="divide-y divide-charcoal/5 text-sm">
            {vendors.map((v) => (
              <li key={v.id} className="flex items-center justify-between px-4 py-3">
                <Link href={`/admin/vendors/${v.id}`} className="font-medium text-forest hover:underline">{v.name}</Link>
                <span className="text-charcoal/60">{v.category}</span>
                <Badge value={v.active ? "confirmed" : "cancelled"} />
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
