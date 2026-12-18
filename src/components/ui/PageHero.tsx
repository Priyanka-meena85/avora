"use client";

import { motion, useReducedMotion } from "motion/react";
import Container from "./Container";
import { ease } from "@/lib/motion";

export default function PageHero({
  eyebrow,
  title,
  description,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
}) {
  const reduced = useReducedMotion();

  return (
    <section className="bg-forest pt-36 pb-16 text-white md:pt-44 md:pb-20">
      <Container>
        <motion.div
          initial={reduced ? false : { opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: ease.out }}
          className="flex max-w-2xl flex-col gap-4"
        >
          {eyebrow && (
            <span className="text-[12px] font-semibold uppercase tracking-[0.25em] text-gold">
              {eyebrow}
            </span>
          )}
          <h1 className="font-display text-4xl font-medium text-balance md:text-5xl">{title}</h1>
          {description && <p className="text-white/75 leading-relaxed">{description}</p>}
        </motion.div>
      </Container>
    </section>
  );
}
