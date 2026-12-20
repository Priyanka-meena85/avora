import type { Metadata } from "next";
import { requireStaffPage } from "@/lib/admin-guard";
import { getSettings } from "@/lib/settings";
import ActionForm from "@/components/admin/ActionForm";
import { Card, PageHeader, inputCls, labelCls } from "@/components/admin/ui";
import { saveSettings } from "./actions";

export const metadata: Metadata = { title: "Site & company settings" };

export default async function SettingsPage() {
  await requireStaffPage("cms", "manage");
  const s = await getSettings();
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Site & company settings" description="Announcement banner shown across the website, and company details printed on invoices." />
      <ActionForm action={saveSettings} submitLabel="Save settings" className="flex flex-col gap-6">
        <Card title="Announcement banner">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className={`${labelCls} sm:col-span-2`}>Text<input name="banner_text" maxLength={200} defaultValue={s.banner_text} placeholder="Summer offer: 10% off Bali packages" className={inputCls} /></label>
            <label className={labelCls}>Link (optional)<input name="banner_link" defaultValue={s.banner_link} placeholder="/packages/bali-honeymoon-package" className={inputCls} /></label>
            <label className="flex items-center gap-2 pt-5 text-sm"><input type="checkbox" name="banner_active" defaultChecked={s.banner_active === "true"} /> Show banner</label>
          </div>
        </Card>
        <Card title="Company details (on invoices)">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className={labelCls}>Address<input name="company_address" defaultValue={s.company_address} className={inputCls} /></label>
            <label className={labelCls}>GSTIN<input name="company_gstin" defaultValue={s.company_gstin} className={inputCls} /></label>
          </div>
        </Card>
      </ActionForm>
    </div>
  );
}
