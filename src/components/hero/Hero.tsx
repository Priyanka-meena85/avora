"use client";

import Image from "next/image";
import { motion, useScroll, useTransform, useReducedMotion } from "motion/react";
import { useRef } from "react";
import SearchBar from "./SearchBar";
import RevealText from "@/components/motion/RevealText";
import { images } from "@/lib/demo-data";
import { ease } from "@/lib/motion";

export default function Hero() {
  const ref = useRef<HTMLElement>(null);
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], [0, reduced ? 0 : 140]);
  const overlayOpacity = useTransform(scrollYProgress, [0, 1], [1, reduced ? 1 : 0.6]);

  return (
    <section
      ref={ref}
      className="relative -mt-20 flex min-h-[calc(92vh+5rem)] w-full items-center justify-center overflow-hidden"
    >
      <motion.div className="absolute inset-0" style={{ y }}>
        <Image
          src={images.heroBaliSunset}
          alt="Silhouette of a cliffside temple over the ocean at sunset"
          fill
          priority
          sizes="100vw"
          className="animate-ken-burns object-cover"
        />
      </motion.div>
      <motion.div
        style={{ opacity: overlayOpacity }}
        className="absolute inset-0 bg-gradient-to-b from-charcoal/60 via-charcoal/25 to-charcoal/70"
      />

      <div className="relative z-10 flex w-full flex-col items-center gap-10 px-6 pt-20 pb-28 text-center sm:pb-0">
        <div className="flex flex-col items-center gap-5">
          <motion.span
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: ease.out }}
            className="text-[12px] font-semibold uppercase tracking-[0.3em] text-gold"
          >
            Luxury Journeys, Curated
          </motion.span>
          <RevealText
            as="h1"
            text="Discover the World, Beautifully."
            className="font-display max-w-3xl text-5xl font-medium text-white text-balance md:text-7xl"
          />
          <motion.p
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.5, ease: ease.out }}
            className="max-w-xl text-base text-white/85 md:text-lg"
          >
            Explore handpicked destinations and extraordinary journeys designed around the
            way you love to travel.
          </motion.p>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.75, ease: ease.out }}
          className="w-full max-w-5xl"
        >
          <SearchBar />
        </motion.div>
      </div>
    </section>
  );
}
