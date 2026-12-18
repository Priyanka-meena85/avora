"use client";

import { FormEvent, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Button } from "@/components/ui/Button";
import { ease } from "@/lib/motion";

export default function ForgotPasswordForm() {
  const [sent, setSent] = useState(false);

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSent(true);
  }

  return (
    <AnimatePresence mode="wait">
      {sent ? (
        <motion.p
          key="sent"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: ease.out }}
          className="text-sm text-charcoal/70"
        >
          If an account exists for that email, a reset link will be sent once email delivery is
          connected in a later phase.
        </motion.p>
      ) : (
        <motion.form
          key="form"
          exit={{ opacity: 0 }}
          onSubmit={handleSubmit}
          className="flex flex-col gap-5"
        >
          <label className="flex flex-col gap-1.5">
            <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-charcoal/50">
              Email
            </span>
            <input
              type="email"
              name="email"
              required
              className="rounded-sm border border-charcoal/15 px-4 py-3 text-sm transition-colors focus:border-forest focus:outline-none"
            />
          </label>
          <Button type="submit" className="w-full">
            Send Reset Link
          </Button>
        </motion.form>
      )}
    </AnimatePresence>
  );
}
