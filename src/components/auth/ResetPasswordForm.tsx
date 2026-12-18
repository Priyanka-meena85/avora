"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/Button";
import SuccessMessage from "@/components/ui/SuccessMessage";
import { ease } from "@/lib/motion";

export default function ResetPasswordForm({ token }: { token: string | null }) {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!token) {
      setError("This reset link is invalid or has expired.");
      return;
    }
    setSubmitting(true);
    setError(null);

    const password = new FormData(e.currentTarget).get("password") as string;

    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setError(data?.error ?? "Something went wrong. Please try again.");
        setSubmitting(false);
        return;
      }
      setDone(true);
      setTimeout(() => router.push("/login"), 1500);
    } catch {
      setError("Something went wrong. Please try again.");
      setSubmitting(false);
    }
  }

  if (done) {
    return (
      <SuccessMessage
        title="Password updated"
        description="Your password has been reset. Redirecting you to sign in…"
      />
    );
  }

  if (!token) {
    return (
      <p className="flex items-center gap-2 text-sm text-red-600">
        <AlertCircle size={15} className="shrink-0" />
        This reset link is invalid or has expired. Request a new one from the Forgot Password
        page.
      </p>
    );
  }

  return (
    <motion.form exit={{ opacity: 0 }} onSubmit={handleSubmit} className="flex flex-col gap-5">
      <label className="flex flex-col gap-1.5">
        <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-charcoal/50">
          New Password
        </span>
        <input
          type="password"
          name="password"
          required
          minLength={8}
          className="rounded-sm border border-charcoal/15 px-4 py-3 text-sm transition-colors focus:border-forest focus:outline-none"
        />
        <span className="text-xs text-charcoal/50">At least 8 characters, with a letter and a number.</span>
      </label>
      <AnimatePresence>
        {error && (
          <motion.p
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.25, ease: ease.out }}
            className="flex items-center gap-2 text-sm text-red-600"
          >
            <AlertCircle size={15} className="shrink-0" />
            {error}
          </motion.p>
        )}
      </AnimatePresence>
      <Button type="submit" className="w-full" loading={submitting}>
        Reset Password
      </Button>
    </motion.form>
  );
}
