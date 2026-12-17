"use client";

import { useRef, type ReactNode } from "react";

/**
 * Wraps a control so it drifts a few pixels toward the pointer.
 *
 * The pull is deliberately tiny (6px) and eased, so the control still feels
 * like a button rather than a toy. Keyboard users never trigger it because it
 * only listens to real pointer movement, and the effect is skipped entirely
 * for coarse pointers and reduced-motion users.
 */
export function Magnetic({
  children,
  strength = 0.22,
  className,
}: {
  children: ReactNode;
  /** How far the element may travel, as a share of the pointer offset. */
  strength?: number;
  className?: string;
}) {
  const ref = useRef<HTMLSpanElement | null>(null);

  function onMove(event: React.PointerEvent<HTMLSpanElement>) {
    const node = ref.current;
    if (!node) return;
    if (!window.matchMedia("(pointer: fine)").matches) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const rect = node.getBoundingClientRect();
    const offsetX = event.clientX - (rect.left + rect.width / 2);
    const offsetY = event.clientY - (rect.top + rect.height / 2);
    const limit = 6;
    const x = Math.max(-limit, Math.min(limit, offsetX * strength));
    const y = Math.max(-limit, Math.min(limit, offsetY * strength));
    node.style.transform = `translate3d(${x}px, ${y}px, 0)`;
  }

  function onLeave() {
    const node = ref.current;
    if (!node) return;
    node.style.transform = "translate3d(0, 0, 0)";
  }

  return (
    <span
      ref={ref}
      className={`magnetic ${className ?? ""}`}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
    >
      {children}
    </span>
  );
}
