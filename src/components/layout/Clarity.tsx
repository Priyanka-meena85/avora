"use client";

import { useSyncExternalStore } from "react";
import Script from "next/script";

const ID = process.env.NEXT_PUBLIC_CLARITY_ID;

const subscribe = (cb: () => void) => {
  window.addEventListener("storage", cb);
  return () => window.removeEventListener("storage", cb);
};
const consented = () => window.localStorage.getItem("avora-cookie-consent") === "accepted";

/** Microsoft Clarity heatmaps. Off unless NEXT_PUBLIC_CLARITY_ID is set, and only after the visitor accepts cookies. */
export default function Clarity() {
  const ok = useSyncExternalStore(subscribe, consented, () => false);
  if (!ID || !/^[a-z0-9]{6,20}$/i.test(ID) || !ok) return null;
  return (
    <Script id="clarity" strategy="afterInteractive">
      {`(function(c,l,a,r,i,t,y){c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);})(window,document,"clarity","script","${ID}");`}
    </Script>
  );
}
