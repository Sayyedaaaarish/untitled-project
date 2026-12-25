"use client";

import { useEffect, useRef, useState } from "react";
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
  Orbit,
  Package,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { useSession } from "@/lib/auth-client";

export const NAV_ITEMS = [
  { href: "/pricing", label: "Pricing", icon: Package, requiresAuth: false },
  { href: "/command-center", label: "Command Center", icon: Orbit, requiresAuth: true },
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

  const listRef = useRef<HTMLElement | null>(null);
  const itemRefs = useRef(new Map<string, HTMLAnchorElement>());
  const [pill, setPill] = useState({ top: 0, height: 0, visible: false });

  const activeHref = items.find((item) =>
    pathname === item.href || pathname.startsWith(`${item.href}/`),
  )?.href;

  useEffect(() => {
    const list = listRef.current;
    if (!list || !activeHref) {
      setPill((current) => ({ ...current, visible: false }));
      return;
    }
    const item = itemRefs.current.get(activeHref);
    if (!item) return;

    const update = () => {
      const listRect = list.getBoundingClientRect();
      const itemRect = item.getBoundingClientRect();
      setPill({
        top: itemRect.top - listRect.top,
        height: itemRect.height,
        visible: true,
      });
    };

    update();
    const observer = new ResizeObserver(update);
    observer.observe(list);
    window.addEventListener("resize", update);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", update);
    };
  }, [activeHref, items]);

  return (
    <nav ref={listRef} className="relative flex flex-col gap-1">
      {items.map((item) => {
        const active = item.href === activeHref;
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            ref={(node) => {
              if (node) itemRefs.current.set(item.href, node);
              else itemRefs.current.delete(item.href);
            }}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            className={`group relative flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors duration-300 ${
              active
                ? "text-ice-700"
                : "text-muted-foreground hover:bg-accent hover:text-foreground"
            }`}
          >
            <Icon className="icon-nudge h-4 w-4 shrink-0" aria-hidden />
            <span className="truncate">{item.label}</span>
          </Link>
        );
      })}
      <span
        className="nav-pill"
        aria-hidden
        style={{
          transform: `translateY(${pill.top}px)`,
          height: pill.height,
          opacity: pill.visible ? 1 : 0,
        }}
      />
    </nav>
  );
}
