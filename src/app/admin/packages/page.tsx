import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireStaffPage } from "@/lib/admin-guard";
import { packages as builtIn } from "@/lib/demo-data";
import { buildCatalog } from "@/lib/catalog";
import { Badge, Card, PageHeader, inr } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Packages" };

export default async function PackagesAdmin() {
  await requireStaffPage("packages", "manage");
  const rows = await prisma.package.findMany();
  const hidden = new Set(rows.filter((r) => r.hidden).map((r) => r.slug));
  // Build with nothing hidden so hidden packages still show here (flagged).
  const all = buildCatalog(rows.map((r) => ({ ...r, hidden: false }))).packages;
  const edited = new Set(rows.map((r) => r.slug));
  void builtIn;
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Packages" description="Edit prices, photos and details, hide a package, or add a new one. Changes appear on the site within about five minutes." actions={<Link href="/admin/packages/new" className="rounded-sm bg-forest px-4 py-2 text-sm font-semibold text-white hover:bg-forest-light">+ New package</Link>} />
      <Card className="p-0">
        <ul className="divide-y divide-charcoal/5 text-sm">
          {all.map((p) => (
            <li key={p.slug} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
              <span><Link href={`/admin/packages/${p.slug}`} className="font-medium text-forest hover:underline">{p.title}</Link> <span className="text-charcoal/50">· {p.destinationName} · {p.category} · from {inr(p.priceFromInr)}</span></span>
              <span className="flex items-center gap-2">{edited.has(p.slug) && <span className="text-xs text-charcoal/50">edited</span>}{hidden.has(p.slug) && <Badge value="cancelled" />}</span>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
