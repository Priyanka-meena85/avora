"use client";

import { useState, FormEvent } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, CheckCircle2, Mail } from "lucide-react";
import { ease } from "@/lib/motion";
import AntiSpamFields, { spamFields } from "@/components/forms/AntiSpamFields";
import { trackEvent } from "@/lib/analytics";

export default function NewsletterForm({ variant = "inline" }: { variant?: "inline" | "card" }) {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "submitting" | "submitted" | "error">("idle");

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setStatus("submitting");
    try {
      const res = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, ...spamFields(e.currentTarget) }),
      });
      if (res.ok) trackEvent("newsletter_signup");
      setStatus(res.ok ? "submitted" : "error");
    } catch {
      setStatus("error");
    }
  }

  if (variant === "card") {
    return (
      <AnimatePresence mode="wait">
        {status === "submitted" ? (
          <motion.p
            key="success"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: ease.out }}
            className="flex items-center gap-2 text-sm text-sage"
          >
            <CheckCircle2 size={16} />
            Thank you — you&rsquo;re on the list.
          </motion.p>
        ) : (
          <motion.form
            key="form"
            exit={{ opacity: 0 }}
            onSubmit={handleSubmit}
            className="flex flex-col gap-3"
          >
          <AntiSpamFields />
            <div className="relative">
              <Mail size={15} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-white/50" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Your email address"
                className="w-full rounded-sm border border-white/15 bg-black/20 py-3 pl-10 pr-4 text-sm text-white placeholder:text-white/50 transition-colors focus:border-gold focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={status === "submitting"}
              className="group flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-gold to-gold-light px-5 py-3 text-[13px] font-semibold text-forest transition-all duration-200 hover:brightness-105 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-70"
            >
              {status === "submitting" ? "Subscribing…" : "Subscribe"}
              <ArrowRight size={15} className="transition-transform duration-300 group-hover:translate-x-1" />
            </button>
            {status === "error" && (
              <p className="text-xs text-red-300">Something went wrong. Please try again.</p>
            )}
          </motion.form>
        )}
      </AnimatePresence>
    );
  }

  return (
    <AnimatePresence mode="wait">
      {status === "submitted" ? (
        <motion.p
          key="success"
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: ease.out }}
          className="flex items-center gap-2 text-sm text-sage"
        >
          <CheckCircle2 size={16} />
          Thank you — you&rsquo;re on the list for upcoming journeys and offers.
        </motion.p>
      ) : (
        <motion.form
          key="form"
          exit={{ opacity: 0 }}
          onSubmit={handleSubmit}
          className="flex w-full max-w-md gap-3"
        >
          <AntiSpamFields />
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Your email address"
            className="min-w-0 flex-1 rounded-sm border border-white/25 bg-white/10 px-4 py-3 text-sm text-white placeholder:text-white/50 transition-colors focus:border-gold focus:outline-none"
          />
          <button
            type="submit"
            disabled={status === "submitting"}
            className="shrink-0 rounded-sm bg-gold px-5 py-3 text-[13px] font-semibold uppercase tracking-[0.08em] text-charcoal transition-all duration-200 hover:bg-gold-light active:scale-95 disabled:cursor-not-allowed disabled:opacity-70"
          >
            {status === "submitting" ? "Subscribing…" : "Subscribe"}
          </button>
        </motion.form>
      )}
    </AnimatePresence>
  );
}
