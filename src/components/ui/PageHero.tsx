"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { ChevronRight, Compass } from "lucide-react";
import Container from "./Container";
import ParallaxImage from "@/components/motion/ParallaxImage";
import { ease } from "@/lib/motion";

export default function PageHero({
  eyebrow,
  title,
  description,
  image,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  image: string;
}) {
  const reduced = useReducedMotion();

  return (
    <section className="relative overflow-hidden bg-forest pt-36 pb-20 text-white md:pt-44 md:pb-24">
      <ParallaxImage src={image} alt="" className="opacity-35" strength={40} priority />
      <div className="absolute inset-0 bg-gradient-to-t from-forest via-forest/85 to-forest/60" />
      <motion.div
        aria-hidden
        className="pointer-events-none absolute -right-20 -top-20 text-white/[0.06]"
        animate={{ rotate: reduced ? 0 : 360 }}
        transition={{ duration: reduced ? 0 : 90, repeat: reduced ? 0 : Infinity, ease: "linear" }}
      >
        <Compass strokeWidth={0.4} className="h-72 w-72" />
      </motion.div>

      <Container className="relative">
        <motion.div
          initial={reduced ? false : { opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: ease.out }}
          className="flex max-w-2xl flex-col gap-4"
        >
          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-[13px] text-white/55">
            <Link href="/" className="transition-colors hover:text-white">
              Home
            </Link>
            <ChevronRight size={13} />
            <span className="text-white/80">{title}</span>
          </nav>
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
