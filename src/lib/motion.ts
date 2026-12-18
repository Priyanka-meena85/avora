// Centralized animation tokens — timing, easing and variants used across the
// site, so motion stays consistent instead of ad-hoc per component.
import type { Variants, Transition } from "motion/react";

export const ease = {
  // Editorial, slightly decelerated — used for most entrances.
  out: [0.16, 1, 0.3, 1],
  // Smooth in/out for hovers and toggles.
  inOut: [0.65, 0, 0.35, 1],
} as const;

export const duration = {
  fast: 0.25,
  base: 0.5,
  slow: 0.9,
  cinematic: 1.6,
};

export const springSnappy: Transition = { type: "spring", stiffness: 320, damping: 28, mass: 0.6 };

export const fadeUp: Variants = {
  hidden: { opacity: 0, y: 28 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: duration.slow, ease: ease.out },
  },
};

export const fadeIn: Variants = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { duration: duration.base, ease: ease.out } },
};

export const scaleIn: Variants = {
  hidden: { opacity: 0, scale: 0.96 },
  show: { opacity: 1, scale: 1, transition: { duration: duration.base, ease: ease.out } },
};

export const clipReveal: Variants = {
  hidden: { clipPath: "inset(0 0 100% 0)", opacity: 0.4 },
  show: {
    clipPath: "inset(0 0 0% 0)",
    opacity: 1,
    transition: { duration: duration.slow, ease: ease.out },
  },
};

export function staggerContainer(stagger = 0.12, delayChildren = 0): Variants {
  return {
    hidden: {},
    show: {
      transition: { staggerChildren: stagger, delayChildren },
    },
  };
}

export const viewportOnce = { once: true, margin: "-80px" } as const;
