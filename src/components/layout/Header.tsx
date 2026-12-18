"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { mainNav, siteConfig } from "@/config/site";
import CurrencySelector from "./CurrencySelector";
import { Menu, X } from "lucide-react";
import { ease } from "@/lib/motion";

export default function Header() {
  const pathname = usePathname();
  const isHome = pathname === "/";
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [lastPathname, setLastPathname] = useState(pathname);
  const reduced = useReducedMotion();

  if (pathname !== lastPathname) {
    setLastPathname(pathname);
    setMobileOpen(false);
  }

  useEffect(() => {
    if (!isHome) return;
    function onScroll() {
      setScrolled(window.scrollY > 40);
    }
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [isHome]);

  const transparent = isHome && !scrolled && !mobileOpen;

  return (
    <header
      className={`sticky top-0 z-50 transition-[background-color,border-color,backdrop-filter] duration-500 ${
        transparent ? "bg-transparent" : "bg-ivory/95 backdrop-blur-sm border-b border-charcoal/5"
      }`}
    >
      <div className="mx-auto flex h-20 w-full max-w-[1400px] items-center justify-between px-6 md:px-10">
        <Link
          href="/"
          className="group flex shrink-0 items-center gap-2.5 md:gap-3"
          aria-label={siteConfig.shortName}
        >
          <span className="relative h-10 w-[92px] shrink-0 transition-transform duration-300 group-hover:scale-105 md:h-11 md:w-[101px]">
            <Image
              src="/logo-mark.png"
              alt=""
              fill
              priority
              sizes="100px"
              className="object-contain object-left"
            />
          </span>
          <span className="relative h-6 w-[118px] shrink-0 md:h-7 md:w-[138px]">
            <Image
              src="/logo-wordmark.png"
              alt={siteConfig.shortName}
              fill
              priority
              sizes="140px"
              className="object-contain object-left"
            />
          </span>
        </Link>

        <nav className="hidden items-center gap-8 lg:flex">
          {mainNav.map((item) => (
            <NavLink key={item.href} href={item.href} transparent={transparent}>
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="hidden items-center gap-6 lg:flex">
          <CurrencySelector dark={transparent} />
          <NavLink href="/login" transparent={transparent}>
            Account
          </NavLink>
          <Link
            href="/explore-tours"
            className={`group relative overflow-hidden rounded-sm border px-6 py-2.5 text-[13px] font-semibold uppercase tracking-[0.08em] transition-colors active:scale-[0.97] ${
              transparent
                ? "border-white text-white hover:text-forest"
                : "border-forest bg-forest text-white hover:text-forest"
            }`}
          >
            <span
              className={`absolute inset-0 origin-left scale-x-0 transition-transform duration-300 ease-out group-hover:scale-x-100 ${
                transparent ? "bg-white" : "bg-gold"
              }`}
            />
            <span className="relative">Book Your Trip</span>
          </Link>
        </div>

        <button
          type="button"
          aria-label={mobileOpen ? "Close menu" : "Open menu"}
          className={`lg:hidden transition-colors ${transparent ? "text-white" : "text-forest"}`}
          onClick={() => setMobileOpen((v) => !v)}
        >
          <AnimatePresence mode="wait" initial={false}>
            {mobileOpen ? (
              <motion.span
                key="close"
                initial={reduced ? false : { rotate: -90, opacity: 0 }}
                animate={{ rotate: 0, opacity: 1 }}
                exit={reduced ? undefined : { rotate: 90, opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="flex"
              >
                <X size={26} />
              </motion.span>
            ) : (
              <motion.span
                key="menu"
                initial={reduced ? false : { rotate: 90, opacity: 0 }}
                animate={{ rotate: 0, opacity: 1 }}
                exit={reduced ? undefined : { rotate: -90, opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="flex"
              >
                <Menu size={26} />
              </motion.span>
            )}
          </AnimatePresence>
        </button>
      </div>

      <AnimatePresence initial={false}>
        {mobileOpen && (
          <motion.div
            initial={reduced ? false : { height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={reduced ? undefined : { height: 0, opacity: 0 }}
            transition={{ duration: 0.35, ease: ease.inOut }}
            className="overflow-hidden border-t border-charcoal/10 bg-ivory lg:hidden"
          >
            <div className="px-6 py-6">
              <nav className="flex flex-col gap-5">
                {mainNav.map((item, i) => (
                  <motion.div
                    key={item.href}
                    initial={reduced ? false : { opacity: 0, x: -12 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.05 * i, duration: 0.3, ease: ease.out }}
                  >
                    <Link href={item.href} className="text-base font-medium text-charcoal hover:text-forest">
                      {item.label}
                    </Link>
                  </motion.div>
                ))}
                <Link href="/login" className="text-base font-medium text-charcoal hover:text-forest">
                  Account
                </Link>
              </nav>
              <div className="mt-6 flex items-center justify-between">
                <CurrencySelector />
                <Link
                  href="/explore-tours"
                  className="rounded-sm border border-forest bg-forest px-6 py-2.5 text-[13px] font-semibold uppercase tracking-[0.08em] text-white"
                >
                  Book Your Trip
                </Link>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}

function NavLink({
  href,
  transparent,
  children,
}: {
  href: string;
  transparent: boolean;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      className={`group relative text-sm font-medium tracking-wide transition-colors ${
        transparent ? "text-white/90 hover:text-white" : "text-charcoal hover:text-forest"
      }`}
    >
      {children}
      <span
        className={`absolute -bottom-1 left-0 h-px w-full origin-left scale-x-0 transition-transform duration-300 ease-out group-hover:scale-x-100 ${
          transparent ? "bg-white" : "bg-gold"
        }`}
      />
    </Link>
  );
}
