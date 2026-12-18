"use client";

import { useState, useRef, useEffect } from "react";
import { AnimatePresence, motion } from "motion/react";
import { currencies } from "@/config/site";
import { ease } from "@/lib/motion";
import { useCurrency } from "@/lib/currency";

export default function CurrencySelector({ dark = false }: { dark?: boolean }) {
  const [open, setOpen] = useState(false);
  const { currency: selected, setCurrency } = useCurrency();
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="listbox"
        className={`text-sm font-medium tracking-wide transition-colors ${
          dark ? "text-white/90 hover:text-white" : "text-charcoal hover:text-forest"
        }`}
      >
        {selected}
      </button>
      <AnimatePresence>
        {open && (
          <motion.ul
            role="listbox"
            initial={{ opacity: 0, y: -6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.97 }}
            transition={{ duration: 0.18, ease: ease.out }}
            className="absolute right-0 mt-3 w-56 origin-top-right rounded-sm border border-charcoal/10 bg-white py-2 shadow-xl z-50"
          >
            {currencies.map((c) => (
              <li key={c.code}>
                <button
                  type="button"
                  role="option"
                  aria-selected={selected === c.code}
                  onClick={() => {
                    setCurrency(c.code);
                    setOpen(false);
                  }}
                  className={`flex w-full items-center justify-between px-4 py-2 text-sm transition-colors hover:bg-sage/40 ${
                    selected === c.code ? "text-forest font-semibold" : "text-charcoal"
                  }`}
                >
                  <span>{c.code} &middot; {c.label}</span>
                  <span className="text-charcoal/50">{c.symbol}</span>
                </button>
              </li>
            ))}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
}
