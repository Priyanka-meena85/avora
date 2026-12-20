import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireStaffPage } from "@/lib/admin-guard";
import ActionForm from "@/components/admin/ActionForm";
import ImageField from "@/components/admin/ImageField";
import { Badge, Card, PageHeader, fmtDate, inputCls, labelCls } from "@/components/admin/ui";
import { deletePost, savePost } from "./actions";

export const metadata: Metadata = { title: "Journal posts" };

export default async function PostsPage({ searchParams }: { searchParams: Promise<{ edit?: string }> }) {
  await requireStaffPage("cms", "manage");
  const { edit } = await searchParams;
  const posts = await prisma.post.findMany({ orderBy: { createdAt: "desc" }, take: 200 });
  const cur = edit ? posts.find((p) => p.id === edit) : undefined;
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Journal posts" description={'Articles on the Travel Journal. Formatting: ## Heading, **bold**, *italic*, [link](https://…), "- " bullet lists, "1. " numbered lists, "> " quotes, and ![caption](/api/media/…) on its own line for an image (upload in Media library). Built-in sample articles remain until you publish your own.'} />
      <Card title={cur ? `Edit: ${cur.title}` : "New post"}>
        <ActionForm key={cur?.id ?? "new"} action={savePost} submitLabel={cur ? "Save post" : "Create post"} className="grid gap-3">
          {cur && <input type="hidden" name="id" value={cur.id} />}
          <div className="grid gap-3 sm:grid-cols-2">
            <label className={labelCls}>Title<input name="title" required defaultValue={cur?.title} className={inputCls} /></label>
            <label className={labelCls}>Slug<input name="slug" required defaultValue={cur?.slug} readOnly={!!cur} className={inputCls} /></label>
          </div>
          <label className={labelCls}>Excerpt<input name="excerpt" required defaultValue={cur?.excerpt} className={inputCls} /></label>
          <div className={labelCls}>Image (optional)<ImageFieldOptional defaultValue={cur?.image ?? ""} /></div>
          <label className={labelCls}>Article<textarea name="body" required rows={12} defaultValue={cur?.body} className={inputCls} /></label>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="published" defaultChecked={cur?.published} /> Published</label>
        </ActionForm>
        {cur && <Link href="/admin/posts" className="mt-3 inline-block text-sm text-forest hover:underline">Cancel editing</Link>}
      </Card>
      <Card className="p-0">
        <ul className="divide-y divide-charcoal/5 text-sm">
          {posts.map((p) => (
            <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
              <span><Link href={`/admin/posts?edit=${p.id}`} className="font-medium text-forest hover:underline">{p.title}</Link> <span className="text-charcoal/70">· /{p.slug} · {fmtDate(p.createdAt)}</span></span>
              <span className="flex items-center gap-3"><Badge value={p.published ? "confirmed" : "pending"} /><ActionForm action={deletePost} submitLabel="Delete" confirm="Delete this post?" buttonClassName="text-xs font-medium text-red-600 hover:underline"><input type="hidden" name="id" value={p.id} /></ActionForm></span>
            </li>
          ))}
          {posts.length === 0 && <li className="px-4 py-3 text-charcoal/70">No posts yet.</li>}
        </ul>
      </Card>
    </div>
  );
}

function ImageFieldOptional({ defaultValue }: { defaultValue: string }) {
  return <ImageField name="image" defaultValue={defaultValue} optional />;
}
