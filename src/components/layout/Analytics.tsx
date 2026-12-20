"use client";

import { useSyncExternalStore } from "react";
import Script from "next/script";

const ID = process.env.NEXT_PUBLIC_GA_ID;

const subscribe = (cb: () => void) => {
  window.addEventListener("storage", cb);
  return () => window.removeEventListener("storage", cb);
};
const consented = () => window.localStorage.getItem("avora-cookie-consent") === "accepted";

/** Google Analytics 4. Off unless NEXT_PUBLIC_GA_ID (G-XXXXXXXXXX) is set, and only after the visitor accepts cookies. */
export default function Analytics() {
  const ok = useSyncExternalStore(subscribe, consented, () => false);
  if (!ID || !/^G-[A-Z0-9]{6,14}$/i.test(ID) || !ok) return null;
  return (
    <>
      <Script src={`https://www.googletagmanager.com/gtag/js?id=${ID}`} strategy="afterInteractive" />
      <Script id="ga4" strategy="afterInteractive">
        {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}window.gtag=gtag;gtag('js',new Date());gtag('config','${ID}',{anonymize_ip:true});`}
      </Script>
    </>
  );
}
