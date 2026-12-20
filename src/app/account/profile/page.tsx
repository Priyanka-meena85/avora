import type { Metadata } from "next";
import Link from "next/link";
import { getPortal } from "@/lib/customer-portal";
import ActionForm from "@/components/admin/ActionForm";
import { Card, inputCls, labelCls } from "@/components/admin/ui";
import { updateProfile } from "../actions";

export const metadata: Metadata = { title: "Profile" };

export default async function ProfilePage() {
  const portal = await getPortal();
  if (portal.status !== "ok") return null;
  const c = portal.customer;
  return (
    <div className="flex max-w-2xl flex-col gap-6">
      <Card title="Your details">
        <ActionForm action={updateProfile} submitLabel="Save profile" className="grid gap-4 sm:grid-cols-2">
          <label className={labelCls}>Full name<input name="name" required defaultValue={c.name} className={inputCls} /></label>
          <label className={labelCls}>Email (can&rsquo;t be changed)<input value={portal.user.email} disabled className={`${inputCls} bg-ivory`} /></label>
          <label className={labelCls}>Phone<input name="phone" defaultValue={c.phone ?? ""} className={inputCls} /></label>
          <label className={labelCls}>Address<input name="address" defaultValue={c.address ?? ""} className={inputCls} /></label>
        </ActionForm>
      </Card>
      <Card title="Password">
        <p className="text-sm text-charcoal/70">To change your password, <Link href="/forgot-password" className="font-semibold text-forest hover:underline">request a reset link</Link>.</p>
      </Card>
    </div>
  );
}
