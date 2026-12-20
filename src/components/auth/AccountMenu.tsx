"use client";

import Link from "next/link";
import { useState } from "react";
import { useSession, signOut } from "next-auth/react";
import { AnimatePresence, motion } from "motion/react";
import { CalendarDays, ChevronDown, LogOut, User } from "lucide-react";

export default function AccountMenu({ transparent }: { transparent: boolean }) {
  const { data: session, status } = useSession();
  const [open, setOpen] = useState(false);

  const linkClasses = `group relative flex items-center gap-1.5 text-sm font-medium tracking-wide transition-colors ${
    transparent ? "text-white/90 hover:text-white" : "text-charcoal hover:text-forest"
  }`;

  if (status === "loading") {
    return <span className={`text-sm ${transparent ? "text-white/50" : "text-charcoal/70"}`}>&nbsp;</span>;
  }

  if (!session?.user) {
    return (
      <Link href="/login" className={linkClasses}>
        Account
        <span
          className={`absolute -bottom-1 left-0 h-px w-full origin-left scale-x-0 transition-transform duration-300 ease-out group-hover:scale-x-100 ${
            transparent ? "bg-white" : "bg-gold"
          }`}
        />
      </Link>
    );
  }

  const firstName = session.user.name?.split(" ")[0] ?? "Account";

  return (
    <div className="relative" onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setOpen(false)}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={`${linkClasses} outline-none`}
      >
        <User size={15} />
        {firstName}
        <ChevronDown size={13} className={`transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.97 }}
            transition={{ duration: 0.15 }}
            className="absolute right-0 top-full mt-3 w-48 origin-top-right rounded-sm border border-charcoal/10 bg-white py-2 shadow-xl"
          >
            <p className="truncate border-b border-charcoal/10 px-4 pb-2 text-xs text-charcoal/70">
              {session.user.email}
            </p>
            <Link
              href="/account"
              onClick={() => setOpen(false)}
              className="flex w-full items-center gap-2 px-4 py-2.5 text-left text-sm text-charcoal hover:bg-ivory hover:text-forest"
            >
              <User size={14} />
              My account
            </Link>
            {session.user.isAdmin && (
              <Link
                href="/admin"
                onClick={() => setOpen(false)}
                className="flex w-full items-center gap-2 px-4 py-2.5 text-left text-sm text-charcoal hover:bg-ivory hover:text-forest"
              >
                <CalendarDays size={14} />
                Admin panel
              </Link>
            )}
            <button
              type="button"
              onClick={() => signOut({ callbackUrl: "/" })}
              className="flex w-full items-center gap-2 px-4 py-2.5 text-left text-sm text-charcoal hover:bg-ivory hover:text-forest"
            >
              <LogOut size={14} />
              Log out
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
