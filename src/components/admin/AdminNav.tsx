"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3, Briefcase, CalendarDays, CheckSquare, CreditCard, FileText, History, Inbox, LayoutDashboard,
  Map, Receipt, Star, ShoppingBag, Truck, UserRound, Users, Wallet, Bell, Globe, Image as ImageIcon, Package, Newspaper, ShieldCheck, Hotel, Stamp, IdCard, Tag, Mail, Settings,
} from "lucide-react";

const ICONS = {
  dashboard: LayoutDashboard, leads: Inbox, customers: UserRound, quotations: FileText, bookings: ShoppingBag,
  payments: CreditCard, invoices: Receipt, expenses: Wallet, vendors: Truck, trips: Map, tasks: CheckSquare,
  reports: BarChart3, reviews: Star, departures: CalendarDays, team: Users, audit: History, work: Briefcase,
  destinations: Globe, media: ImageIcon, packages: Package, posts: Newspaper, security: ShieldCheck, notifications: Bell, resources: Hotel, visa: Stamp, employees: IdCard, coupons: Tag, campaigns: Mail, settings: Settings,
};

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
