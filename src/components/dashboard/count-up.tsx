"use client";

import { useEffect, useRef, useState } from "react";

function prefersReducedMotion() {
  if (typeof window === "undefined") return true;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function easeOutCubic(t: number) {
  return 1 - Math.pow(1 - t, 3);
}

/**
 * Counts a number up from its previous value to the next one.
 *
 * The animation always starts from the value currently on screen, so a data
 * refresh reads as the figure moving rather than as a flicker. With
 * `startOnView` the first count-up waits until the figure scrolls into view,
 * then runs from zero up to the value the server already delivered.
 */
export function CountUp({
  value,
  format = (v) => Math.round(v).toLocaleString("en-IN"),
  duration = 1100,
  className,
  startOnView = false,
}: {
  value: number;
  format?: (value: number) => string;
  duration?: number;
  className?: string;
  /** Hold the count back until the figure is on screen. */
  startOnView?: boolean;
}) {
  const [display, setDisplay] = useState(value);
  const [armed, setArmed] = useState(!startOnView);
  const fromRef = useRef(value);
  const firstRunRef = useRef(true);
  const frameRef = useRef<number | null>(null);
  const hostRef = useRef<HTMLSpanElement | null>(null);

  // Wait for the figure to reach the viewport before the first count-up.
  useEffect(() => {
    if (!startOnView) return;
    const node = hostRef.current;
    if (!node) return;

    if (prefersReducedMotion()) {
      setArmed(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setArmed(true);
          observer.disconnect();
        }
      },
      { threshold: 0.4 },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [startOnView]);

  useEffect(() => {
    if (!armed) return;

    if (prefersReducedMotion()) {
      fromRef.current = value;
      setDisplay(value);
      firstRunRef.current = false;
      return;
    }

    const from = firstRunRef.current ? 0 : fromRef.current;
    firstRunRef.current = false;
    const delta = value - from;
    if (delta === 0) {
      fromRef.current = value;
      return;
    }

    const start = performance.now();
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      const next = from + delta * easeOutCubic(progress);
      setDisplay(next);
      if (progress < 1) {
        frameRef.current = requestAnimationFrame(tick);
      } else {
        fromRef.current = value;
      }
    };

    frameRef.current = requestAnimationFrame(tick);
    return () => {
      if (frameRef.current) cancelAnimationFrame(frameRef.current);
      fromRef.current = value;
    };
  }, [value, duration, armed]);

  return (
    <span ref={hostRef} className={className} aria-label={format(value)}>
      {format(display)}
    </span>
  );
}
