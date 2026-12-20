"use client";

import Script from "next/script";
import { useEffect, useRef } from "react";

const SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;

/**
 * Bot defences placed inside a <form>:
 *  - a honeypot field humans never see (bots fill it in),
 *  - the time the form appeared (instant submissions are rejected server-side),
 *  - Cloudflare Turnstile (free CAPTCHA) when NEXT_PUBLIC_TURNSTILE_SITE_KEY is set.
 * Read the values with spamFields(form) when submitting.
 */
export default function AntiSpamFields() {
  const started = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (started.current) started.current.value = String(Date.now());
  }, []);
  return (
    <>
      <div aria-hidden="true" style={{ position: "absolute", left: "-10000px", width: 1, height: 1, overflow: "hidden" }}>
        <label>
          Leave this field empty
          <input type="text" name="website" tabIndex={-1} autoComplete="off" defaultValue="" />
        </label>
      </div>
      <input ref={started} type="hidden" name="_t" defaultValue="" />
      {SITE_KEY && (
        <>
          <Script src="https://challenges.cloudflare.com/turnstile/v0/api.js" strategy="lazyOnload" async defer />
          <div className="cf-turnstile" data-sitekey={SITE_KEY} data-theme="light" />
        </>
      )}
    </>
  );
}

/** Values to merge into the JSON body of a form submission. */
export function spamFields(form: HTMLFormElement | EventTarget | null): { website: string; _t: string; turnstileToken?: string } {
  const f = form instanceof HTMLFormElement ? new FormData(form) : new FormData();
  return {
    website: String(f.get("website") ?? ""),
    _t: String(f.get("_t") ?? ""),
    turnstileToken: (f.get("cf-turnstile-response") as string | null) || undefined,
  };
}
