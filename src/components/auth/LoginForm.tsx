"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { AnimatePresence, motion } from "motion/react";
import { AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/Button";

export default function LoginForm() {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    const formData = new FormData(e.currentTarget);
    const email = formData.get("email") as string;
    const password = formData.get("password") as string;

    const result = await signIn("credentials", {
      email,
      password,
      redirect: false,
    });

    if (result?.error) {
      setError("Incorrect email or password.");
      setSubmitting(false);
      return;
    }

    const next = new URLSearchParams(window.location.search).get("callbackUrl");
    // Only same-site paths: never redirect to an attacker-supplied URL.
    const safe = next && next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/\\") ? next : "/";
    router.refresh();
    router.push(safe);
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
      <AnimatePresence>
        {error && (
          <motion.p
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="flex items-center gap-2 overflow-hidden text-sm text-red-700"
          >
            <AlertCircle size={15} className="shrink-0" />
            {error}
          </motion.p>
        )}
      </AnimatePresence>
      <Button type="submit" className="w-full" loading={submitting}>
        Sign In
      </Button>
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
