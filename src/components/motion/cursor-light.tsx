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

    // The loop only runs while the light is still catching up with the
    // pointer. Once it has arrived it stops, and the next pointer move
    // starts it again, an idle page costs nothing.
    let animating = false;

    const paint = () => {
      const next = current.current;
      const goal = target.current;
      const dx = goal.x - next.x;
      const dy = goal.y - next.y;
      next.x += dx * 0.16;
      next.y += dy * 0.16;
      node.style.setProperty("--cursor-x", `${next.x}px`);
      node.style.setProperty("--cursor-y", `${next.y}px`);
      if (Math.abs(dx) < 0.3 && Math.abs(dy) < 0.3) {
        animating = false;
        frame.current = null;
        return;
      }
      frame.current = requestAnimationFrame(paint);
    };

    const onMove = (event: PointerEvent) => {
      target.current = { x: event.clientX, y: event.clientY };
      if (!visible.current) {
        visible.current = true;
        current.current = { x: event.clientX, y: event.clientY };
        node.classList.add("cursor-light-visible");
      }
      if (!animating) {
        animating = true;
        frame.current = requestAnimationFrame(paint);
      }
    };

    const onLeave = () => {
      visible.current = false;
      node.classList.remove("cursor-light-visible");
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerleave", onLeave);

    return () => {
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerleave", onLeave);
      if (frame.current) cancelAnimationFrame(frame.current);
    };
  }, []);

  return <div ref={ref} className="cursor-light" aria-hidden />;
}
