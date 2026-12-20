"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { AnimatePresence, motion } from "motion/react";
import { AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/Button";
import SuccessMessage from "@/components/ui/SuccessMessage";
import AntiSpamFields, { spamFields } from "@/components/forms/AntiSpamFields";
import { trackEvent } from "@/lib/analytics";

export default function RegisterForm() {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    const formData = new FormData(e.currentTarget);
    const name = formData.get("name") as string;
    const email = formData.get("email") as string;
    const password = formData.get("password") as string;

    try {
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password, ...spamFields(e.currentTarget) }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error ?? "Something went wrong. Please try again.");
        setSubmitting(false);
        return;
      }

      const signInResult = await signIn("credentials", {
        email,
        password,
        redirect: false,
      });

      trackEvent("sign_up");
      if (signInResult?.error) {
        // Account was created but auto sign-in failed — send them to log in manually.
        setSuccess(true);
        setSubmitting(false);
        setTimeout(() => router.push("/login"), 1400);
        return;
      }

      setSuccess(true);
      router.refresh();
      setTimeout(() => router.push("/"), 1200);
    } catch {
      setError("Couldn't reach the server. Please try again.");
      setSubmitting(false);
    }
  }

  if (success) {
    return (
      <SuccessMessage
        title="Welcome to Avora"
        description="Your account has been created. Redirecting you now…"
      />
    );
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-5">
          <AntiSpamFields />
      <Input label="Full Name" name="name" required />
      <Input label="Email" name="email" type="email" required />
      <Input
        label="Password"
        name="password"
        type="password"
        required
        minLength={8}
        hint="At least 8 characters, with a letter and a number."
      />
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
        Create Account
      </Button>
    </form>
  );
}

function Input({
  label,
  name,
  type = "text",
  required,
  minLength,
  hint,
}: {
  label: string;
  name: string;
  type?: string;
  required?: boolean;
  minLength?: number;
  hint?: string;
}) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-charcoal/70">
        {label}
      </span>
      <input
        type={type}
        name={name}
        required={required}
        minLength={minLength}
        className="rounded-sm border border-charcoal/15 px-4 py-3 text-sm transition-colors focus:border-forest focus:outline-none"
      />
      {hint && <span className="text-xs text-charcoal/70">{hint}</span>}
    </label>
  );
}
