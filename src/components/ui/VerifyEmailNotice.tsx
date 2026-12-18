"use client";

import { useEffect, useState } from "react";
import { useSearchParams, useRouter, usePathname } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { CheckCircle2, XCircle } from "lucide-react";
import { ease } from "@/lib/motion";

export default function VerifyEmailNotice() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  // Lazy initializer: captures the query param once, on first render, so the
  // banner survives the router.replace below clearing it from the URL.
  const [status, setStatus] = useState<"success" | "invalid" | null>(() => {
    const verify = searchParams.get("verify");
    return verify === "success" || verify === "invalid" ? verify : null;
  });

  useEffect(() => {
    if (status) router.replace(pathname, { scroll: false });
    // Run once on mount only — consumes the query param then clears it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!status) return;
    const timer = setTimeout(() => setStatus(null), 6000);
    return () => clearTimeout(timer);
  }, [status]);

  return (
    <AnimatePresence>
      {status && (
        <motion.div
          initial={{ opacity: 0, y: -16 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -16 }}
          transition={{ duration: 0.3, ease: ease.out }}
          className="fixed inset-x-0 top-20 z-[60] mx-auto flex w-fit max-w-[90vw] items-center gap-2 rounded-sm border px-5 py-3 text-sm shadow-lg md:top-24"
          style={
            status === "success"
              ? { background: "#f0f7f1", borderColor: "#2f5d3a33", color: "#2f5d3a" }
              : { background: "#fdf1f1", borderColor: "#b4454533", color: "#b44545" }
          }
        >
          {status === "success" ? <CheckCircle2 size={16} /> : <XCircle size={16} />}
          {status === "success"
            ? "Your email has been verified."
            : "That verification link is invalid or has expired."}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
