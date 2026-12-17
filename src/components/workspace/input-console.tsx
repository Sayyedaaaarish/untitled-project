"use client";

import { useState, type ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ChevronDown, SlidersHorizontal } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * The input side of a tool.
 *
 * Once a result exists the console collapses into a slim bar so the result
 * takes over the screen, and the user can reopen it to refine the brief.
 */
export function InputConsole({
  title,
  description,
  children,
  collapsed,
  summary,
  className,
  defaultCollapsed = false,
}: {
  title: string;
  description?: string;
  children: ReactNode;
  /** When true the console starts folded away. */
  collapsed?: boolean;
  /** Text shown on the folded bar. */
  summary?: string;
  className?: string;
  defaultCollapsed?: boolean;
}) {
  const reduceMotion = useReducedMotion();
  const [open, setOpen] = useState(!defaultCollapsed);
  const isOpen = collapsed ? open : true;

  return (
    <motion.section
      layout={!reduceMotion}
      className={cn(
        "ws-console surface overflow-hidden rounded-2xl border",
        className,
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 sm:px-6">
        <div className="min-w-0">
          <h2 className="flex items-center gap-2 text-sm font-medium">
            <SlidersHorizontal className="h-3.5 w-3.5 text-ice-700" aria-hidden />
            {title}
          </h2>
          {description && isOpen ? (
            <p className="mt-1 text-sm text-muted-foreground">{description}</p>
          ) : null}
          {!isOpen && summary ? (
            <p className="mt-1 truncate text-sm text-muted-foreground">{summary}</p>
          ) : null}
        </div>

        {collapsed ? (
          <button
            type="button"
            onClick={() => setOpen((value) => !value)}
            className="pressable inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-xs text-muted-foreground transition-colors hover:text-foreground"
            aria-expanded={open}
          >
            {open ? "Hide brief" : "Refine brief"}
            <ChevronDown
              className={cn(
                "h-3.5 w-3.5 transition-transform",
                open && "rotate-180",
              )}
              aria-hidden
            />
          </button>
        ) : null}
      </div>

      <AnimatePresence initial={false}>
        {isOpen ? (
          <motion.div
            key="body"
            initial={reduceMotion ? false : { height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={reduceMotion ? undefined : { height: 0, opacity: 0 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden"
          >
            <div className="border-t border-border/70 px-5 py-5 sm:px-6">{children}</div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </motion.section>
  );
}
