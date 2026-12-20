"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { inputCls } from "@/components/admin/ui";

export default function DocumentUpload({ applicationId }: { applicationId: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch(`/api/v1/visa/${applicationId}/documents`, { method: "POST", body: new FormData(form) });
      const json = await res.json().catch(() => null);
      if (res.ok && json?.success) {
        form.reset();
        setMsg({ ok: true, text: "Uploaded." });
        router.refresh();
      } else setMsg({ ok: false, text: json?.message ?? "Upload failed." });
    } catch {
      setMsg({ ok: false, text: "Upload failed. Check your connection." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="flex flex-wrap items-center gap-3">
      <input type="file" name="file" accept="application/pdf,image/jpeg,image/png" required className={`${inputCls} max-w-xs`} />
      <button disabled={busy} className="rounded-sm bg-forest px-4 py-2 text-sm font-semibold text-white hover:bg-forest-light disabled:opacity-60">{busy ? "Uploading…" : "Upload (PDF/JPG/PNG, max 4 MB)"}</button>
      {msg && <span role="status" className={`text-sm ${msg.ok ? "text-forest" : "text-red-600"}`}>{msg.text}</span>}
    </form>
  );
}
