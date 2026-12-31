"use client";

import { useSyncExternalStore } from "react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { Cookie } from "lucide-react";
import { ease } from "@/lib/motion";

const STORAGE_KEY = "avora-cookie-consent";

function subscribe(callback: () => void) {
  window.addEventListener("storage", callback);
  return () => window.removeEventListener("storage", callback);
}

function getSnapshot() {
  return window.localStorage.getItem(STORAGE_KEY) === null;
}

function getServerSnapshot() {
  return false;
}

export default function CookieConsent() {
  const visible = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  function accept() {
    window.localStorage.setItem(STORAGE_KEY, "accepted");
    window.dispatchEvent(new Event("storage"));
  }

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 40 }}
          transition={{ duration: 0.4, ease: ease.out }}
          className="fixed inset-x-0 bottom-0 z-[60] px-3 pb-3 sm:px-4 sm:pb-4 md:px-6 md:pb-6"
        >
          <div className="mx-auto flex max-w-3xl items-center gap-3 rounded-sm border border-gold/20 bg-forest px-4 py-3 text-white shadow-2xl sm:gap-6 sm:px-6 sm:py-5">
            <Cookie size={22} className="hidden shrink-0 text-gold sm:block" />
            <p className="flex-1 text-xs leading-snug text-white/80 sm:text-sm sm:leading-relaxed">
              We use cookies to improve your experience. See our{" "}
              <Link href="/cookie-policy" className="font-semibold text-gold underline underline-offset-4">
                Cookie Policy
              </Link>
              .
            </p>
            <button
              type="button"
              onClick={accept}
              className="shrink-0 rounded-sm bg-gold px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-charcoal transition-colors duration-200 hover:bg-gold-light active:scale-95 sm:px-6 sm:py-2.5 sm:text-[13px]"
            >
              Accept
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
