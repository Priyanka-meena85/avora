"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { X } from "lucide-react";

export default function SiteBanner() {
  const [banner, setBanner] = useState<{ text: string; link: string } | null>(null);

  useEffect(() => {
    let live = true;
    fetch("/api/v1/site-banner")
      .then((r) => r.json())
      .then((j: { active: boolean; text: string; link: string }) => {
        if (!live || !j.active) return;
        if (sessionStorage.getItem("banner-dismissed") === j.text) return;
        setBanner({ text: j.text, link: j.link });
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, []);

  if (!banner) return null;
  const isInternal = banner.link.startsWith("/");
  return (
    <div role="status" className="fixed inset-x-4 bottom-4 z-50 mx-auto flex max-w-xl items-center justify-between gap-3 rounded-sm bg-forest px-4 py-3 text-sm text-white shadow-xl">
      <span>
        {banner.text}{" "}
        {banner.link && (isInternal ? <Link href={banner.link} className="font-semibold underline">Learn more</Link> : <a href={banner.link} rel="noopener noreferrer" target="_blank" className="font-semibold underline">Learn more</a>)}
      </span>
      <button type="button" aria-label="Dismiss" onClick={() => { sessionStorage.setItem("banner-dismissed", banner.text); setBanner(null); }}><X size={16} /></button>
    </div>
  );
}
