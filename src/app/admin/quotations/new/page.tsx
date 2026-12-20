import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { requireStaffPage } from "@/lib/admin-guard";
import { getCatalog } from "@/lib/catalog";
import ActionForm from "@/components/admin/ActionForm";
import { Card, PageHeader, inputCls, labelCls } from "@/components/admin/ui";
import { QUOTE_LINES } from "@/lib/constants";
import { createQuotation } from "../actions";

export const metadata: Metadata = { title: "New quotation" };

export default async function NewQuotationPage({ searchParams }: { searchParams: Promise<{ customer?: string; enquiry?: string; package?: string }> }) {
  const { getPackageBySlug, packages } = await getCatalog();
  await requireStaffPage("quotations", "manage");
  const sp = await searchParams;
  const customers = await prisma.customer.findMany({ where: { deletedAt: null }, orderBy: { name: "asc" }, select: { id: true, name: true, email: true }, take: 500 });
  const pkg = sp.package ? getPackageBySlug(sp.package) : undefined;
  const valid = new Date();
  valid.setUTCDate(valid.getUTCDate() + 14);
  const validDefault = valid.toISOString().slice(0, 10);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="New quotation" description="Blank line items are ignored. Amounts are in whole rupees." />
      <Card>
        <ActionForm action={createQuotation} submitLabel="Create quotation" className="flex flex-col gap-5">
          {sp.enquiry && <input type="hidden" name="enquiryId" value={sp.enquiry} />}
          <div className="grid gap-4 sm:grid-cols-2">
            <label className={labelCls}>Customer
              <select name="customerId" required defaultValue={sp.customer ?? ""} className={inputCls}>
                <option value="" disabled>Select…</option>
                {customers.map((c) => <option key={c.id} value={c.id}>{c.name}{c.email ? ` (${c.email})` : ""}</option>)}
              </select>
            </label>
            <label className={labelCls}>Package (optional)
              <select name="packageSlug" defaultValue={pkg?.slug ?? ""} className={inputCls}>
                <option value="">Custom trip</option>
                {packages.map((p) => <option key={p.slug} value={p.slug}>{p.title}</option>)}
              </select>
            </label>
            <label className={`${labelCls} sm:col-span-2`}>Title
              <input name="title" required defaultValue={pkg?.title ?? ""} className={inputCls} />
            </label>
          </div>
          <fieldset className="flex flex-col gap-2">
            <legend className={`${labelCls} mb-1`}>Line items</legend>
            {Array.from({ length: QUOTE_LINES }).map((_, i) => (
              <div key={i} className="grid grid-cols-[1fr_80px_130px] gap-2">
                <input name={`desc_${i}`} placeholder="Description" defaultValue={i === 0 && pkg ? `${pkg.title} – per adult` : ""} className={inputCls} />
                <input name={`qty_${i}`} type="number" min={1} defaultValue={1} className={inputCls} aria-label="Quantity" />
                <input name={`price_${i}`} type="number" min={0} defaultValue={i === 0 && pkg ? pkg.priceFromInr : 0} className={inputCls} aria-label="Unit price" />
              </div>
            ))}
          </fieldset>
          <div className="grid gap-4 sm:grid-cols-3">
            <label className={labelCls}>Discount (₹)<input name="discountInr" type="number" min={0} defaultValue={0} className={inputCls} /></label>
            <label className={labelCls}>Tax %<input name="taxPercent" type="number" min={0} max={40} defaultValue={5} className={inputCls} /></label>
            <label className={labelCls}>Valid until<input name="validUntil" type="date" required defaultValue={validDefault} className={inputCls} /></label>
          </div>
          <label className={labelCls}>Notes to customer<textarea name="notes" rows={3} className={inputCls} /></label>
        </ActionForm>
      </Card>
    </div>
  );
}
