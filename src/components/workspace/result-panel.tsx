"use client";

import type { ReactNode } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";

/**
 * The frame a finished result appears in.
 *
 * Children are staggered so the result reads as it assembles itself rather
 * than appearing in one jump. With reduced motion the children simply show.
 */
export function ResultPanel({
  eyebrow,
  title,
  subtitle,
  actions,
  children,
  className,
  tone = "default",
}: {
  eyebrow?: string;
  title: ReactNode;
  subtitle?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
  tone?: "default" | "ice";
}) {
  const reduceMotion = useReducedMotion();

  const container = {
    hidden: {},
    show: {
      transition: { staggerChildren: reduceMotion ? 0 : 0.07, delayChildren: 0.04 },
    },
  };

  const item = {
    hidden: reduceMotion ? { opacity: 1 } : { opacity: 0, y: 14 },
    show: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] as const },
    },
  };

  return (
    <motion.section
      initial={reduceMotion ? false : { opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
      className={cn(
        "ws-result surface relative overflow-hidden rounded-2xl border",
        tone === "ice" && "border-ice/25",
        className,
      )}
    >
      <div className="ws-result-beam" aria-hidden />
      <motion.div variants={container} initial="hidden" animate="show">
        <motion.div
          variants={item}
          className="flex flex-wrap items-start justify-between gap-4 border-b border-border/70 px-5 py-5 sm:px-7"
        >
          <div className="min-w-0">
            {eyebrow ? (
              <p className="ws-kicker">{eyebrow}</p>
            ) : null}
            <h2 className="mt-1 text-lg font-semibold tracking-tight sm:text-xl">
              {title}
            </h2>
            {subtitle ? (
              <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>
            ) : null}
          </div>
          {actions ? <div className="flex items-center gap-2">{actions}</div> : null}
        </motion.div>

        <motion.div variants={item} className="px-5 py-5 sm:px-7">
          {children}
        </motion.div>
      </motion.div>
    </motion.section>
  );
}

/** A titled block inside a result, so long outputs stay readable. */
export function ResultBlock({
  title,
  icon,
  children,
  className,
}: {
  title: string;
  icon?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("ws-block space-y-3", className)}>
      <h3 className="flex items-center gap-2 text-xs font-medium uppercase tracking-[0.14em] text-muted-foreground">
        {icon}
        {title}
      </h3>
      {children}
    </section>
  );
}
