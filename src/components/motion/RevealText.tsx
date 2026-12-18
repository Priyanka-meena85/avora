"use client";

import { motion, useReducedMotion } from "motion/react";
import { ease } from "@/lib/motion";

// Splits text into words and reveals them with a staggered fade+rise —
// used sparingly, for hero-level headlines only.
export default function RevealText({
  text,
  className = "",
  delay = 0,
  as: Tag = "span",
}: {
  text: string;
  className?: string;
  delay?: number;
  as?: "span" | "h1" | "h2";
}) {
  const reduced = useReducedMotion();
  const words = text.split(" ");

  const MotionTag = motion[Tag];

  return (
    <MotionTag
      className={className}
      initial="hidden"
      animate="show"
      variants={{
        show: {
          transition: { staggerChildren: reduced ? 0 : 0.055, delayChildren: reduced ? 0 : delay },
        },
      }}
      aria-label={text}
    >
      {words.map((word, i) => (
        <span key={i} className="inline-block overflow-hidden align-top pb-[0.15em]">
          <motion.span
            className="inline-block"
            variants={{
              hidden: { y: reduced ? "0%" : "110%" },
              show: { y: "0%", transition: { duration: reduced ? 0 : 0.7, ease: ease.out } },
            }}
          >
            {word}
            {i < words.length - 1 ? " " : ""}
          </motion.span>
        </span>
      ))}
    </MotionTag>
  );
}
