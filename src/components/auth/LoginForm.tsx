"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Button } from "@/components/ui/Button";

export default function LoginForm() {
  const [notice, setNotice] = useState(false);

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setNotice(true);
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-5">
      <Input label="Email" name="email" type="email" required />
      <Input label="Password" name="password" type="password" required />
      <div className="text-right">
        <Link href="/forgot-password" className="text-xs text-forest hover:underline">
          Forgot password?
        </Link>
      </div>
      <Button type="submit" className="w-full">
        Sign In
      </Button>
      <AnimatePresence>
        {notice && (
          <motion.p
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden text-center text-xs text-charcoal/55"
          >
            Authentication isn&rsquo;t connected yet in this build — this is a UI-only preview of
            the sign-in flow.
          </motion.p>
        )}
      </AnimatePresence>
    </form>
  );
}

function Input({
  label,
  name,
  type = "text",
  required,
}: {
  label: string;
  name: string;
  type?: string;
  required?: boolean;
}) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-charcoal/50">
        {label}
      </span>
      <input
        type={type}
        name={name}
        required={required}
        className="rounded-sm border border-charcoal/15 px-4 py-3 text-sm transition-colors focus:border-forest focus:outline-none"
      />
    </label>
  );
}
