import type { Metadata } from "next";
import { requireStaffPage } from "@/lib/admin-guard";
import PackageForm from "@/components/admin/PackageForm";
import { Card, PageHeader } from "@/components/admin/ui";
import { getCatalog } from "@/lib/catalog";

export const metadata: Metadata = { title: "New package" };

export default async function NewPackage() {
  await requireStaffPage("packages", "manage");
  const { destinations } = await getCatalog();
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="New package" />
      <Card><PackageForm destinations={destinations} /></Card>
    </div>
  );
}
