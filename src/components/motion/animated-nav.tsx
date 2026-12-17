"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

type NavLink = { href: string; label: string };

/**
 * Header navigation with an indicator that slides between items.
 *
 * The indicator is a single element that is moved and resized, so the
 * transition between two links reads as one continuous movement instead of
 * two separate fades.
 */
export function AnimatedNav({ links }: { links: NavLink[] }) {
  const pathname = usePathname();
  const containerRef = useRef<HTMLElement | null>(null);
  const itemRefs = useRef(new Map<string, HTMLAnchorElement>());
  const [indicator, setIndicator] = useState({ left: 0, width: 0, visible: false });

  const activeHref = links.find((link) =>
    link.href === "/" ? pathname === "/" : pathname.startsWith(link.href),
  )?.href;

  useEffect(() => {
    const node = containerRef.current;
    if (!node || !activeHref) {
      setIndicator((current) => ({ ...current, visible: false }));
      return;
    }

    const item = itemRefs.current.get(activeHref);
    if (!item) return;

    const update = () => {
      const containerRect = node.getBoundingClientRect();
      const itemRect = item.getBoundingClientRect();
      setIndicator({
        left: itemRect.left - containerRect.left,
        width: itemRect.width,
        visible: true,
      });
    };

    update();
    const observer = new ResizeObserver(update);
    observer.observe(node);
    window.addEventListener("resize", update);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", update);
    };
  }, [activeHref, links]);

  return (
    <nav
      ref={containerRef}
      className="relative ml-4 hidden items-center gap-1 md:flex"
      aria-label="Primary"
    >
      {links.map((item) => {
        const active = item.href === activeHref;
        return (
          <Link
            key={item.href}
            href={item.href}
            ref={(node) => {
              if (node) itemRefs.current.set(item.href, node);
              else itemRefs.current.delete(item.href);
            }}
            aria-current={active ? "page" : undefined}
            className={`group relative rounded-lg px-3 py-1.5 text-sm transition-colors duration-300 ${
              active
                ? "text-foreground"
                : "text-muted-foreground hover:bg-accent hover:text-foreground"
            }`}
          >
            <span className="icon-nudge inline-flex">{item.label}</span>
          </Link>
        );
      })}
      <span
        className="nav-indicator"
        aria-hidden
        style={{
          transform: `translateX(${indicator.left}px)`,
          width: indicator.width,
          opacity: indicator.visible ? 1 : 0,
        }}
      />
    </nav>
  );
}
