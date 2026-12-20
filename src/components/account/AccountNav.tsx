"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const ITEMS = [
  { href: "/account", label: "Overview" },
  { href: "/account/bookings", label: "My bookings" },
  { href: "/account/quotations", label: "Quotations" },
  { href: "/account/visa", label: "Visa & documents" },
  { href: "/account/saved", label: "Saved packages" },
  { href: "/account/profile", label: "Profile" },
];

export default function AccountNav() {
  const pathname = usePathname();
  return (
    <nav className="flex gap-1 overflow-x-auto lg:flex-col">
      {ITEMS.map((i) => {
        const active = i.href === "/account" ? pathname === "/account" : pathname.startsWith(i.href);
        return (
          <Link key={i.href} href={i.href} className={`whitespace-nowrap rounded-sm px-4 py-2.5 text-sm font-medium transition-colors ${active ? "bg-forest text-white" : "text-charcoal/70 hover:bg-white hover:text-forest"}`}>
            {i.label}
          </Link>
        );
      })}
    </nav>
  );
}
