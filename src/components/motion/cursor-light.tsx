"use client";

import { useEffect, useRef } from "react";

/**
 * A soft light that follows the pointer across the page.
 *
 * Desktop only: touch devices have no pointer to follow, so the component
 * never mounts there. The position is written to two CSS variables and the
 * element itself is moved with a transform, so the browser keeps it on the
 * compositor. Updates are throttled to one frame per animation tick.
 */
export function CursorLight() {
  const ref = useRef<HTMLDivElement | null>(null);
  const frame = useRef<number | null>(null);
  const target = useRef({ x: 0, y: 0 });
  const current = useRef({ x: 0, y: 0 });
  const visible = useRef(false);

  useEffect(() => {
    const fine = window.matchMedia("(pointer: fine)");
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (!fine.matches || reduced.matches) return;

    const node = ref.current;
    if (!node) return;

    const paint = () => {
      const next = current.current;
      const goal = target.current;
      next.x += (goal.x - next.x) * 0.12;
      next.y += (goal.y - next.y) * 0.12;
      node.style.setProperty("--cursor-x", `${next.x}px`);
      node.style.setProperty("--cursor-y", `${next.y}px`);
      frame.current = requestAnimationFrame(paint);
    };

    const onMove = (event: PointerEvent) => {
      target.current = { x: event.clientX, y: event.clientY };
      if (!visible.current) {
        visible.current = true;
        current.current = { x: event.clientX, y: event.clientY };
        node.classList.add("cursor-light-visible");
      }
    };

    const onLeave = () => {
      visible.current = false;
      node.classList.remove("cursor-light-visible");
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerleave", onLeave);
    frame.current = requestAnimationFrame(paint);

    return () => {
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerleave", onLeave);
      if (frame.current) cancelAnimationFrame(frame.current);
    };
  }, []);

  return <div ref={ref} className="cursor-light" aria-hidden />;
}
