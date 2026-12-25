"use client";

import { useEffect, useRef } from "react";

type Layer = {
  el: HTMLElement;
  speed: number;
  speedX: number;
  baseTop: number;
  baseLeft: number;
};

/**
 * One scroll listener and one animation frame for every parallax layer on
 * the page. Layers are registered on mount and removed on unmount, and the
 * loop stops as soon as the last layer is gone.
 */
const layers = new Set<Layer>();
let frame = 0;
let ticking = false;
let listening = false;
let observer: ResizeObserver | null = null;

/**
 * One scroll listener for the whole page, no matter how many layers there are.
 */
function onScroll() {
  schedule();
}

function remeasureAll() {
  for (const layer of layers) {
    const next = measure(layer.el);
    layer.baseTop = next.top;
    layer.baseLeft = next.left;
  }
  schedule();
}

function startListening() {
  if (listening) return;
  listening = true;
  window.addEventListener("scroll", onScroll, { passive: true });
  // Late-loading content moves the layers, so their base position is
  // re-read whenever the page height changes.
  observer = new ResizeObserver(remeasureAll);
  observer.observe(document.body);
}

function stopListening() {
  if (!listening) return;
  listening = false;
  window.removeEventListener("scroll", onScroll);
  observer?.disconnect();
  observer = null;
}

function measure(el: HTMLElement) {
  const previous = el.style.translate;
  el.style.translate = "none";
  const rect = el.getBoundingClientRect();
  el.style.translate = previous;
  return {
    top: rect.top + window.scrollY,
    left: rect.left + window.scrollX,
  };
}

function render() {
  frame = 0;
  ticking = false;
  const height = window.innerHeight;
  const width = window.innerWidth;

  for (const layer of layers) {
    const y = (layer.baseTop - window.scrollY - height / 2) * layer.speed;
    const x = (layer.baseLeft - window.scrollX - width / 2) * layer.speedX;
    layer.el.style.translate = `${x.toFixed(2)}px ${y.toFixed(2)}px`;
  }
}

function schedule() {
  if (ticking) return;
  ticking = true;
  frame = requestAnimationFrame(render);
}

/**
 * Moves its children at a different rate from the page scroll.
 *
 * The offset is derived from the element's measured position, never from its
 * live bounding box, so moving a layer can never feed back into itself.
 */
export function Parallax({
  children,
  speed = 0.15,
  speedX = 0,
  className,
}: {
  children: React.ReactNode;
  /** Vertical travel as a fraction of the scroll distance. */
  speed?: number;
  /** Horizontal travel as a fraction of the horizontal scroll distance. */
  speedX?: number;
  className?: string;
}) {
  const ref = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const layer: Layer = { el, speed, speedX, baseTop: 0, baseLeft: 0 };
    const position = measure(el);
    layer.baseTop = position.top;
    layer.baseLeft = position.left;

    layers.add(layer);
    startListening();
    schedule();

    const onResize = () => {
      const next = measure(el);
      layer.baseTop = next.top;
      layer.baseLeft = next.left;
      schedule();
    };

    window.addEventListener("resize", onResize);

    return () => {
      layers.delete(layer);
      if (layers.size === 0) stopListening();
      window.removeEventListener("resize", onResize);
      el.style.translate = "";
    };
  }, [speed, speedX]);

  return (
    <div ref={ref as never} className={className}>
      {children}
    </div>
  );
}
