"use client";

import { useEffect } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/Button";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <section className="flex min-h-[70vh] flex-col items-center justify-center gap-6 bg-ivory px-6 text-center">
      <span className="font-display text-7xl font-medium text-gold-deep">Oops</span>
      <h1 className="font-display text-3xl font-medium text-forest">
        Something Went Off Course
      </h1>
      <p className="max-w-md text-charcoal/70">
        We hit an unexpected error loading this page. Please try again, or head back
        home while we look into it.
      </p>
      <div className="flex flex-wrap items-center justify-center gap-4">
        <Button onClick={reset}>Try Again</Button>
        <Link
          href="/"
          className="text-sm font-semibold text-forest underline-offset-4 hover:underline"
        >
          Return Home
        </Link>
      </div>
    </section>
  );
}
