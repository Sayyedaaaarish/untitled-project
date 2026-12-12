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
  Package,
  Sparkles,
} from "lucide-react";

export const NAV_ITEMS = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/ideas", label: "Idea Generator", icon: Sparkles },
  { href: "/builder", label: "Business Builder", icon: FileText },
  { href: "/products", label: "Product Studio", icon: Package },
  { href: "/websites", label: "Websites", icon: Globe },
  { href: "/marketing", label: "Marketing", icon: Megaphone },
  { href: "/assistant", label: "AI Assistant", icon: Brain },
  { href: "/learning", label: "Learning", icon: GraduationCap },
  { href: "/projects", label: "My Projects", icon: Package },
];

export function AppNav({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <nav className="flex flex-col gap-1">
      {NAV_ITEMS.map((item) => {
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
