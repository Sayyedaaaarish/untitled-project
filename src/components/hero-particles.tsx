"use client";

import { useEffect, useRef } from "react";

type Particle = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  a: number;
  twinkle: number;
};

/**
 * Cinematic particle field for the hero.
 *
 * Deliberately cheap: a small number of drifting points on one canvas, drawn
 * with plain 2D canvas calls, paused when the tab is hidden or the hero is off
 * screen, and skipped entirely when the user prefers reduced motion.
 */
export function HeroParticles() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const context = canvas.getContext("2d", { alpha: true });
    if (!context) return;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduceMotion) return;

    let width = 0;
    let height = 0;
    let particles: Particle[] = [];
    let frame = 0;
    let running = true;
    let visible = true;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const build = () => {
      const rect = canvas.getBoundingClientRect();
      width = rect.width;
      height = rect.height;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      context.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Fewer, calmer particles on small screens.
      const count = Math.round(Math.min(64, Math.max(24, (width * height) / 26000)));
      particles = Array.from({ length: count }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.12,
        vy: -0.05 - Math.random() * 0.12,
        r: 0.6 + Math.random() * 1.8,
        a: 0.12 + Math.random() * 0.4,
        twinkle: Math.random() * Math.PI * 2,
      }));
    };

    const draw = (time: number) => {
      if (!running) return;
      context.clearRect(0, 0, width, height);

      for (const particle of particles) {
        particle.x += particle.vx;
        particle.y += particle.vy;
        particle.twinkle += 0.012;

        if (particle.y < -10) {
          particle.y = height + 10;
          particle.x = Math.random() * width;
        }
        if (particle.x < -10) particle.x = width + 10;
        if (particle.x > width + 10) particle.x = -10;

        const pulse = particle.a * (0.65 + 0.35 * Math.sin(particle.twinkle));
        const glow = context.createRadialGradient(
          particle.x,
          particle.y,
          0,
          particle.x,
          particle.y,
          particle.r * 6,
        );
        glow.addColorStop(0, `rgba(128, 191, 255, ${pulse})`);
        glow.addColorStop(1, "rgba(128, 191, 255, 0)");
        context.fillStyle = glow;
        context.beginPath();
        context.arc(particle.x, particle.y, particle.r * 6, 0, Math.PI * 2);
        context.fill();

        context.fillStyle = `rgba(120, 156, 205, ${pulse * 0.75})`;
        context.beginPath();
        context.arc(particle.x, particle.y, particle.r * 0.55, 0, Math.PI * 2);
        context.fill();
      }

      frame = requestAnimationFrame(draw);
    };

    build();
    frame = requestAnimationFrame(draw);

    const onResize = () => build();
    window.addEventListener("resize", onResize);

    const onVisibility = () => {
      running = document.visibilityState === "visible";
      if (running) frame = requestAnimationFrame(draw);
      else cancelAnimationFrame(frame);
    };
    document.addEventListener("visibilitychange", onVisibility);

    // Stop rendering when the hero scrolls away.
    const observer = new IntersectionObserver(
      ([entry]) => {
        const next = entry.isIntersecting;
        if (next && !running) {
          running = true;
          frame = requestAnimationFrame(draw);
        } else if (!next) {
          running = false;
          cancelAnimationFrame(frame);
        }
      },
      { threshold: 0 },
    );
    observer.observe(canvas);

    return () => {
      running = false;
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", onResize);
      document.removeEventListener("visibilitychange", onVisibility);
      observer.disconnect();
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden
      className="pointer-events-none absolute inset-0 h-full w-full opacity-70"
    />
  );
}
