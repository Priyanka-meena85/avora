"use client";

import { motion, useReducedMotion, Variants } from "motion/react";
import { ReactNode } from "react";
import { fadeUp, staggerContainer, viewportOnce } from "@/lib/motion";

export default function Reveal({
  children,
  as = "div",
  variants = fadeUp,
  className = "",
  delay = 0,
}: {
  children: ReactNode;
  as?: "div" | "span";
  variants?: Variants;
  className?: string;
  delay?: number;
}) {
  const reduced = useReducedMotion();
  const Component = motion[as];

  return (
    <Component
      initial={reduced ? "show" : "hidden"}
      whileInView="show"
      viewport={viewportOnce}
      variants={variants}
      transition={{ delay: reduced ? 0 : delay }}
      className={className}
    >
      {children}
    </Component>
  );
}

export function RevealGroup({
  children,
  className = "",
  stagger = 0.12,
}: {
  children: ReactNode;
  className?: string;
  stagger?: number;
}) {
  const reduced = useReducedMotion();

  return (
    <motion.div
      initial={reduced ? "show" : "hidden"}
      whileInView="show"
      viewport={viewportOnce}
      variants={staggerContainer(reduced ? 0 : stagger)}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function RevealItem({
  children,
  variants = fadeUp,
  className = "",
}: {
  children: ReactNode;
  variants?: Variants;
  className?: string;
}) {
  return (
    <motion.div variants={variants} className={className}>
      {children}
    </motion.div>
  );
}
