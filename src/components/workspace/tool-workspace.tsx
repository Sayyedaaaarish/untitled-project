"use client";

import type { ReactNode } from "react";
import {
  BrainCircuit,
  Boxes,
  Compass,
  GraduationCap,
  LayoutTemplate,
  Megaphone,
  TrendingUp,
  type LucideIcon,
} from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";

export type ToolKey =
  | "ideas"
  | "builder"
  | "products"
  | "websites"
  | "marketing"
  | "dashboard"
  | "learning"
  | "assistant";

type Identity = {
  icon: LucideIcon;
  /** The short label shown on the workspace chip. */
  kicker: string;
  /** Selects the decorative backdrop so every tool has its own signature. */
  motif: "aurora" | "prism" | "orbit" | "ledger" | "pulse" | "beam" | "steps" | "constellation";
  /** One line describing what the tool actually does. */
  purpose: string;
};

export const TOOL_IDENTITIES: Record<ToolKey, Identity> = {
  ideas: {
    icon: Compass,
    kicker: "Idea Engine",
    motif: "aurora",
    purpose: "Turns your skills into a business you can actually launch.",
  },
  builder: {
    icon: Boxes,
    kicker: "Plan Architect",
    motif: "prism",
    purpose: "Builds the model, pricing, roadmap and day-by-day launch plan.",
  },
  products: {
    icon: LayoutTemplate,
    kicker: "Product Foundry",
    motif: "steps",
    purpose: "Designs a digital product you can produce, price and sell.",
  },
  websites: {
    icon: Compass,
    kicker: "Site Composer",
    motif: "beam",
    purpose: "Writes a landing page and publishes it to a live URL.",
  },
  marketing: {
    icon: Megaphone,
    kicker: "Campaign Studio",
    motif: "pulse",
    purpose: "Plans channels and writes the posts, ads, script and emails.",
  },
  dashboard: {
    icon: TrendingUp,
    kicker: "Command Center",
    motif: "ledger",
    purpose: "Your real revenue, expenses, profit and targets in one place.",
  },
  learning: {
    icon: GraduationCap,
    kicker: "Knowledge Deck",
    motif: "constellation",
    purpose: "Short lessons that turn into measurable progress.",
  },
  assistant: {
    icon: BrainCircuit,
    kicker: "AI Operator",
    motif: "orbit",
    purpose: "Ask anything about pricing, launch, marketing or money.",
  },
};

const STATUS_LABEL: Record<string, string> = {
  idle: "Ready",
  running: "Working",
  done: "Complete",
  error: "Needs attention",
};

/**
 * The frame every tool sits in.
 *
 * Each tool gets its own backdrop motif, glyph and status treatment, so the
 * eight workspaces feel related but unmistakably different.
 */
export function ToolWorkspace({
  tool,
  title,
  description,
  status = "idle",
  elapsed,
  children,
  actions,
  className,
}: {
  tool: ToolKey;
  title: string;
  description: string;
  status?: "idle" | "running" | "done" | "error";
  elapsed?: number;
  children: ReactNode;
  actions?: ReactNode;
  className?: string;
}) {
  const identity = TOOL_IDENTITIES[tool];
  const Icon = identity.icon;
  const reduceMotion = useReducedMotion();

  return (
    <div className={cn("ws-root space-y-6", className)} data-tool={tool}>
      <motion.header
        initial={reduceMotion ? false : { opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
        className="ws-header panel-glow relative overflow-hidden rounded-2xl border"
      >
        <div className="ws-motif" data-motif={identity.motif} aria-hidden />
        <div className="relative flex flex-col gap-5 p-5 sm:p-7 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex min-w-0 items-start gap-4">
            <span className="ws-glyph" aria-hidden>
              <span className="ws-glyph-ring" />
              <Icon className="ws-glyph-icon h-5 w-5" />
            </span>
            <div className="min-w-0">
              <p className="ws-kicker">{identity.kicker}</p>
              <h1 className="font-display mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">
                {title}
              </h1>
              <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-muted-foreground">
                {description}
              </p>
              <p className="mt-2 text-xs text-muted-foreground/80">{identity.purpose}</p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-3">
            {actions}
            <span
              className="ws-status"
              data-status={status}
              aria-live="polite"
            >
              <span className="ws-status-dot" aria-hidden />
              {STATUS_LABEL[status]}
              {status === "running" && typeof elapsed === "number" ? (
                <span className="tabular-nums text-muted-foreground/70">
                  {elapsed}s
                </span>
              ) : null}
            </span>
          </div>
        </div>
      </motion.header>

      {children}
    </div>
  );
}
