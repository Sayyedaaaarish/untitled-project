"use client";

import { useRef, type ReactNode } from "react";

type ToolCardProps = {
  children: ReactNode;
  className?: string;
  as?: "div" | "article" | "li";
};

/**
 * A card that catches a soft highlight following the pointer.
 *
 * The highlight follows the cursor by writing two custom properties, which
 * the stylesheet turns into a radial gradient. Nothing is measured on every
 * move, so the effect stays cheap.
 */
export function ToolCard({ children, className = "", as: Tag = "div" }: ToolCardProps) {
  const ref = useRef<HTMLElement | null>(null);

  function onMove(event: React.PointerEvent) {
    const node = ref.current;
    if (!node) return;
    if (!window.matchMedia("(pointer: fine)").matches) return;
    const rect = node.getBoundingClientRect();
    node.style.setProperty("--spot-x", `${event.clientX - rect.left}px`);
    node.style.setProperty("--spot-y", `${event.clientY - rect.top}px`);
  }

  return (
    <Tag
      ref={ref as React.Ref<never>}
      onPointerMove={onMove}
      className={`tool-card card-glow group rounded-xl border border-border bg-card/70 backdrop-blur-sm ${className}`}
    >
      {children}
    </Tag>
  );
}
