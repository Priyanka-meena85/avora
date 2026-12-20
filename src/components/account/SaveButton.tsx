"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Heart } from "lucide-react";
import { useSession } from "next-auth/react";
import { toggleSaved } from "@/app/account/actions";

export default function SaveButton({ slug }: { slug: string }) {
  const { status } = useSession();
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (status !== "authenticated") return;
    let live = true;
    fetch("/api/v1/my/saved")
      .then((r) => r.json())
      .then((j: { slugs?: string[] }) => live && setSaved(Boolean(j.slugs?.includes(slug))))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [status, slug]);

  const cls = "inline-flex items-center gap-2 rounded-sm border border-charcoal/15 bg-white px-4 py-2 text-sm font-medium text-charcoal hover:border-forest hover:text-forest";
  if (status === "unauthenticated") {
    return <Link href="/login" className={cls}><Heart size={15} /> Sign in to save</Link>;
  }
  return (
    <button
      type="button"
      disabled={busy || status !== "authenticated"}
      onClick={async () => {
        setBusy(true);
        const r = await toggleSaved(slug);
        if (r.ok) setSaved(Boolean(r.saved));
        setBusy(false);
      }}
      className={cls}
      aria-pressed={saved}
    >
      <Heart size={15} className={saved ? "fill-gold text-gold" : ""} /> {saved ? "Saved" : "Save for later"}
    </button>
  );
}
