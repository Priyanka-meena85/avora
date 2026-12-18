"use client";

import { motion, useReducedMotion } from "motion/react";
import { viewportOnce } from "@/lib/motion";

// Decorative animated line connecting the "How It Works" steps on desktop.
export default function PathConnector() {
  const reduced = useReducedMotion();

  return (
    <div
      className="pointer-events-none absolute left-[12.5%] right-[12.5%] top-9 hidden h-px lg:block"
      style={{
        backgroundImage:
          "repeating-linear-gradient(to right, var(--color-gold) 0 6px, transparent 6px 14px)",
      }}
    >
      <motion.div
        className="h-full origin-right bg-ivory"
        initial={{ scaleX: reduced ? 0 : 1 }}
        whileInView={{ scaleX: 0 }}
        viewport={viewportOnce}
        transition={{ duration: reduced ? 0 : 1.2, ease: "easeInOut" }}
        style={{ width: "100%" }}
      />
    </div>
  );
}
