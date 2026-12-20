import type { Metadata } from "next";
import Image from "next/image";
import { prisma } from "@/lib/prisma";
import { requireStaffPage } from "@/lib/admin-guard";
import MediaUpload from "@/components/admin/MediaUpload";
import { Card, PageHeader } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Media library" };

export default async function MediaPage() {
  await requireStaffPage("cms", "manage");
  const items = await prisma.media.findMany({ orderBy: { createdAt: "desc" }, take: 60, select: { id: true, filename: true, size: true } });
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Media library" description="Upload website images (JPG or PNG, max 3 MB) and copy the link into a package gallery or journal post." />
      <Card><MediaUpload /></Card>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {items.map((m) => (
          <figure key={m.id} className="rounded-sm border border-charcoal/10 bg-white p-2 text-xs">
            <div className="relative aspect-[4/3] overflow-hidden rounded-sm bg-ivory"><Image src={`/api/media/${m.id}`} alt={m.filename} fill sizes="25vw" className="object-cover" unoptimized /></div>
            <figcaption className="mt-2 break-all font-mono text-[11px]">/api/media/{m.id}</figcaption>
          </figure>
        ))}
        {items.length === 0 && <p className="text-sm text-charcoal/70">Nothing uploaded yet.</p>}
      </div>
    </div>
  );
}
