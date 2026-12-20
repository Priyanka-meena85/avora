import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireStaffPage } from "@/lib/admin-guard";
import { buildCatalog } from "@/lib/catalog";
import ActionForm from "@/components/admin/ActionForm";
import ImageField from "@/components/admin/ImageField";
import { Badge, Card, PageHeader, inputCls, labelCls } from "@/components/admin/ui";
import { saveDestination } from "./actions";

export const metadata: Metadata = { title: "Destinations" };

export default async function DestinationsAdmin({ searchParams }: { searchParams: Promise<{ edit?: string }> }) {
  await requireStaffPage("packages", "manage");
  const { edit } = await searchParams;
  const rows = await prisma.destination.findMany();
  const hiddenSet = new Set(rows.filter((r) => r.hidden).map((r) => r.slug));
  const all = buildCatalog([], rows.map((r) => ({ ...r, hidden: false }))).destinations;
  const cur = edit ? all.find((d) => d.slug === edit) : undefined;
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Destinations" description="Places that packages belong to. Add a new destination, then create packages in it." />
      <Card title={cur ? `Edit: ${cur.name}` : "New destination"}>
        <ActionForm key={cur?.slug ?? "new"} action={saveDestination} submitLabel="Save destination" className="grid gap-3 sm:grid-cols-2">
          {!cur && <input type="hidden" name="isNew" value="1" />}
          <label className={labelCls}>Slug<input name="slug" required defaultValue={cur?.slug} readOnly={!!cur} className={inputCls} /></label>
          <label className={labelCls}>Name<input name="name" required defaultValue={cur?.name} className={inputCls} /></label>
          <label className={labelCls}>Country<input name="country" required defaultValue={cur?.country} className={inputCls} /></label>
          <label className={labelCls}>Region<select name="region" defaultValue={cur?.region ?? "international"} className={inputCls}><option value="international">International</option><option value="domestic">Domestic</option></select></label>
          <label className={`${labelCls} sm:col-span-2`}>Tagline<input name="tagline" required defaultValue={cur?.tagline} className={inputCls} /></label>
          <div className={`${labelCls} sm:col-span-2`}>Image<ImageField name="image" defaultValue={cur?.image} /></div>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="hidden" defaultChecked={cur ? hiddenSet.has(cur.slug) : false} /> Hidden from site</label>
        </ActionForm>
        {cur && <Link href="/admin/destinations" className="mt-3 inline-block text-sm text-forest hover:underline">Cancel editing</Link>}
      </Card>
      <Card className="p-0">
        <ul className="divide-y divide-charcoal/5 text-sm">
          {all.map((d) => (
            <li key={d.slug} className="flex items-center justify-between px-4 py-3">
              <span><Link href={`/admin/destinations?edit=${d.slug}`} className="font-medium text-forest hover:underline">{d.name}</Link> <span className="text-charcoal/70">· {d.country} · {d.region}</span></span>
              {hiddenSet.has(d.slug) && <Badge value="cancelled" />}
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
