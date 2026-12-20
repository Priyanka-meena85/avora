import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireStaffPage } from "@/lib/admin-guard";
import { buildCatalog, getCatalog } from "@/lib/catalog";
import PackageForm from "@/components/admin/PackageForm";
import { Card, PageHeader } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Edit package" };

export default async function EditPackage({ params }: { params: Promise<{ slug: string }> }) {
  await requireStaffPage("packages", "manage");
  const { slug } = await params;
  const rows = await prisma.package.findMany();
  const { destinations } = await getCatalog();
  const pkg = buildCatalog(rows.map((r) => ({ ...r, hidden: false }))).getPackageBySlug(slug);
  if (!pkg) notFound();
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={pkg.title} description={`/packages/${pkg.slug}`} />
      <Card><PackageForm destinations={destinations} pkg={pkg} hidden={rows.find((r) => r.slug === slug)?.hidden ?? false} /></Card>
    </div>
  );
}
