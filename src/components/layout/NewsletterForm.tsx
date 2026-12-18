"use client";

import { useState, FormEvent } from "react";
import { AnimatePresence, motion } from "motion/react";
import { CheckCircle2 } from "lucide-react";
import { ease } from "@/lib/motion";

export default function NewsletterForm() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "submitted">("idle");

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    // TODO: wire to POST /api/newsletter once the backend subscriber
    // endpoint exists (Section 13: Newsletter Subscribers admin section).
    setStatus("submitted");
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
            className="shrink-0 rounded-sm bg-gold px-5 py-3 text-[13px] font-semibold uppercase tracking-[0.08em] text-charcoal transition-all duration-200 hover:bg-gold-light active:scale-95"
          >
            Subscribe
          </button>
        </motion.form>
      )}
    </AnimatePresence>
  );
}
