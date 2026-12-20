"use client";

import { useState } from "react";
import { inputCls } from "@/components/admin/ui";

/** Text input for an image URL with an "Upload" button that stores the file in the media library. */
export default function ImageField({ name, defaultValue = "", optional = false }: { name: string; defaultValue?: string; optional?: boolean }) {
  const [value, setValue] = useState(defaultValue);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  async function upload(file: File | undefined) {
    if (!file) return;
    setBusy(true);
    setMsg("");
    try {
      const body = new FormData();
      body.set("file", file);
      const res = await fetch("/api/v1/media", { method: "POST", body });
      const json = await res.json().catch(() => null);
      if (res.ok && json?.data?.url) setValue(json.data.url);
      else setMsg(json?.message ?? "Upload failed.");
    } catch {
      setMsg("Upload failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-1">
      <input name={name} value={value} onChange={(e) => setValue(e.target.value)} required={!optional} className={inputCls} placeholder="https://images.unsplash.com/… or upload" />
      <div className="flex items-center gap-3 text-xs">
        <input type="file" accept="image/jpeg,image/png" disabled={busy} onChange={(e) => upload(e.target.files?.[0])} />
        {busy && <span>Uploading…</span>}
        {msg && <span className="text-red-600">{msg}</span>}
      </div>
    </div>
  );
}
