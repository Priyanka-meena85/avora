"use client";

import { useEffect } from "react";

/** Remembers a ?ref=CODE referral link so it can be applied when the visitor later books. */
export default function RefCapture() {
  useEffect(() => {
    const ref = new URLSearchParams(window.location.search).get("ref");
    if (ref && /^[A-Za-z0-9]{4,20}$/.test(ref)) localStorage.setItem("avora-ref", ref.toUpperCase());
  }, []);
  return null;
}
