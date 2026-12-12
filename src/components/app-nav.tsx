"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Brain,
  FileText,
  Globe,
  GraduationCap,
  LayoutDashboard,
  Megaphone,
  MessageSquare,
  Package,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { useSession } from "@/lib/auth-client";

export const NAV_ITEMS = [
  { href: "/pricing", label: "Pricing", icon: Package, requiresAuth: false },
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard, requiresAuth: true },
  { href: "/ideas", label: "Idea Generator", icon: Sparkles, requiresAuth: true },
  { href: "/builder", label: "Business Builder", icon: FileText, requiresAuth: true },
  { href: "/products", label: "Product Studio", icon: Package, requiresAuth: true },
  { href: "/websites", label: "Websites", icon: Globe, requiresAuth: true },
  { href: "/marketing", label: "Marketing Studio", icon: Megaphone, requiresAuth: true },
  { href: "/assistant", label: "AI Assistant", icon: Brain, requiresAuth: true },
  { href: "/learning", label: "Learning Center", icon: GraduationCap, requiresAuth: true },
  { href: "/projects", label: "My Projects", icon: Package, requiresAuth: true },
  { href: "/feedback", label: "Feedback & Bugs", icon: MessageSquare, requiresAuth: true },
];

const ADMIN_ITEM = {
  href: "/admin",
  label: "Beta Review",
  icon: ShieldCheck,
  requiresAuth: true,
};

export function AppNav({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const { data: session } = useSession();
  const isAdmin = (session?.user as { role?: string } | undefined)?.role === "admin";
  // Signed out, the nav only shows pages a visitor can actually reach.
  const items = session?.user
    ? isAdmin
      ? [...NAV_ITEMS, ADMIN_ITEM]
      : NAV_ITEMS
    : NAV_ITEMS.filter((item) => !item.requiresAuth);

  return (
    <nav className="flex flex-col gap-1">
      {items.map((item) => {
        const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors ${
              active
                ? "bg-emerald/15 text-emerald-300 ring-1 ring-emerald/25"
                : "text-muted-foreground hover:bg-white/5 hover:text-foreground"
            }`}
          >
            <Icon className="h-4 w-4 shrink-0" aria-hidden />
            <span className="truncate">{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
