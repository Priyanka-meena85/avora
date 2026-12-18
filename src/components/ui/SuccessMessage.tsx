"use client";

import { motion } from "motion/react";
import { CheckCircle2 } from "lucide-react";
import { ease } from "@/lib/motion";

export default function SuccessMessage({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.4, ease: ease.out }}
      className="flex flex-col items-center gap-3 rounded-sm border border-forest/20 bg-sage/30 p-8 text-center"
    >
      <motion.div
        initial={{ scale: 0, rotate: -45 }}
        animate={{ scale: 1, rotate: 0 }}
        transition={{ duration: 0.4, delay: 0.1, ease: "backOut" }}
      >
        <CheckCircle2 size={36} className="text-forest" />
      </motion.div>
      <h3 className="font-display text-2xl font-semibold text-forest">{title}</h3>
      <p className="text-sm text-charcoal/70">{description}</p>
    </motion.div>
  );
}
