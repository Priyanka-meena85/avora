import type { Metadata } from "next";
import Link from "next/link";
import { getPortal } from "@/lib/customer-portal";
import { getCatalog } from "@/lib/catalog";
import { prisma } from "@/lib/prisma";
import { Card, Empty, inr } from "@/components/admin/ui";
import SaveButton from "@/components/account/SaveButton";

export const metadata: Metadata = { title: "Saved packages" };

export default async function SavedPage() {
  const { getPackageBySlug } = await getCatalog();
  const portal = await getPortal();
  if (portal.status !== "ok") return null;
  const rows = await prisma.savedPackage.findMany({ where: { customerId: portal.customer.id }, orderBy: { createdAt: "desc" } });
  const pkgs = rows.map((r) => getPackageBySlug(r.packageSlug)).filter((p): p is NonNullable<typeof p> => !!p);
  if (pkgs.length === 0) return <Empty>Nothing saved yet. Tap “Save for later” on any package to keep it here.</Empty>;
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {pkgs.map((p) => (
        <Card key={p.slug}>
          <Link href={`/packages/${p.slug}`} className="font-semibold text-forest hover:underline">{p.title}</Link>
          <p className="text-sm text-charcoal/70">{p.destinationName}, {p.country} · {p.durationDays} days · from {inr(p.priceFromInr)}</p>
          <div className="mt-3"><SaveButton slug={p.slug} /></div>
        </Card>
      ))}
    </div>
  );
}
