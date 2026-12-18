"use client";

import { motion, useReducedMotion } from "motion/react";
import { ReactNode } from "react";

// template.tsx remounts on every navigation (unlike layout.tsx), giving each
// route a subtle fade/rise entrance without a page-transition library.
export default function Template({ children }: { children: ReactNode }) {
  const reduced = useReducedMotion();

  return (
    <motion.div
      initial={{ opacity: reduced ? 1 : 0, y: reduced ? 0 : 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: reduced ? 0 : 0.4, ease: [0.16, 1, 0.3, 1] }}
    >
      {children}
    </motion.div>
  );
}
