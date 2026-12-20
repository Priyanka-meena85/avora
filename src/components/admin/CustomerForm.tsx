"use client";

import ActionForm from "@/components/admin/ActionForm";
import { inputCls, labelCls } from "@/components/admin/ui";
import type { ActionResult } from "@/lib/action-result";

export interface CustomerValues {
  id?: string;
  name?: string;
  email?: string | null;
  phone?: string | null;
  address?: string | null;
  preferences?: string | null;
  notes?: string | null;
}

export default function CustomerForm({
  action,
  values = {},
  submitLabel,
}: {
  action: (prev: ActionResult | null, form: FormData) => Promise<ActionResult>;
  values?: CustomerValues;
  submitLabel: string;
}) {
  return (
    <ActionForm action={action} submitLabel={submitLabel} className="grid gap-4 sm:grid-cols-2">
      {values.id && <input type="hidden" name="id" value={values.id} />}
      <label className={labelCls}>
        Name
        <input name="name" required defaultValue={values.name} className={inputCls} />
      </label>
      <label className={labelCls}>
        Email
        <input name="email" type="email" defaultValue={values.email ?? ""} className={inputCls} />
      </label>
      <label className={labelCls}>
        Phone
        <input name="phone" defaultValue={values.phone ?? ""} className={inputCls} />
      </label>
      <label className={labelCls}>
        Address
        <input name="address" defaultValue={values.address ?? ""} className={inputCls} />
      </label>
      <label className={`${labelCls} sm:col-span-2`}>
        Travel preferences
        <input name="preferences" defaultValue={values.preferences ?? ""} className={inputCls} />
      </label>
      <label className={`${labelCls} sm:col-span-2`}>
        Internal notes
        <textarea name="notes" defaultValue={values.notes ?? ""} rows={3} className={inputCls} />
      </label>
    </ActionForm>
  );
}
