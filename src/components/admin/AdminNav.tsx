"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarDays, History, LayoutDashboard, Inbox, Users } from "lucide-react";

const ICONS = { dashboard: LayoutDashboard, leads: Inbox, departures: CalendarDays, team: Users, audit: History };

export interface NavItem {
  href: string;
  label: string;
  icon: keyof typeof ICONS;
}

export default function AdminNav({ items }: { items: NavItem[] }) {
  const pathname = usePathname();
  return (
    <nav className="flex gap-1 overflow-x-auto lg:flex-col">
      {items.map((item) => {
        const Icon = ICONS[item.icon];
        const active = item.href === "/admin" ? pathname === "/admin" : pathname.startsWith(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            className={`flex items-center gap-2.5 whitespace-nowrap rounded-sm px-4 py-2.5 text-sm font-medium transition-colors ${
              active ? "bg-forest text-white" : "text-charcoal/70 hover:bg-white hover:text-forest"
            }`}
          >
            <Icon size={16} />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
