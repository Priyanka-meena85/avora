"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function MediaUpload() {
  const router = useRouter();
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  async function upload(files: FileList | null) {
    if (!files?.length) return;
    setBusy(true);
    setMsg("");
    for (const file of Array.from(files)) {
      const body = new FormData();
      body.set("file", file);
      const res = await fetch("/api/v1/media", { method: "POST", body });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        setMsg(`${file.name}: ${json?.message ?? "upload failed"}`);
        break;
      }
    }
    setBusy(false);
    router.refresh();
  }

  return (
    <div className="flex items-center gap-3 text-sm">
      <input type="file" multiple accept="image/jpeg,image/png" disabled={busy} onChange={(e) => upload(e.target.files)} />
      {busy && <span>Uploading…</span>}
      {msg && <span className="text-red-600">{msg}</span>}
    </div>
  );
}
