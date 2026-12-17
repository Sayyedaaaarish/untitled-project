"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import {
  Brain,
  FileText,
  Globe,
  GraduationCap,
  LayoutDashboard,
  Megaphone,
  Package,
  Sparkles,
  type LucideIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export type ToolTourStep = {
  id: string;
  href: string;
  label: string;
  short: string;
  detail: string;
  icon: LucideIcon;
};

/**
 * The eight tools of WEALTHOS, in the order a new founder meets them.
 */
export const TOOL_TOUR: ToolTourStep[] = [
  {
    id: "dashboard",
    href: "/dashboard",
    label: "Wealth Dashboard",
    short: "Your money, live",
    detail:
      "Record the money that actually moves and watch revenue, expenses, profit and targets update — no invented numbers.",
    icon: LayoutDashboard,
  },
  {
    id: "ideas",
    href: "/ideas",
    label: "Idea Generator",
    short: "Find the idea",
    detail:
      "Give it your skills, budget and hours. It returns one idea with customers, pricing, competition and a first seven days.",
    icon: Sparkles,
  },
  {
    id: "builder",
    href: "/builder",
    label: "Business Builder",
    short: "Plan the launch",
    detail:
      "Turn the idea into a model, pricing tiers, a launch roadmap and a day-by-day plan you can follow.",
    icon: FileText,
  },
  {
    id: "products",
    href: "/products",
    label: "Product Studio",
    short: "Build something to sell",
    detail:
      "Design an ebook, template, guide or planner with the outline, cover copy, a real sample section and a price in rupees.",
    icon: Package,
  },
  {
    id: "websites",
    href: "/websites",
    label: "Website Builder",
    short: "Get online",
    detail:
      "Write a landing page for your offer and publish it to a live URL you can send to anyone.",
    icon: Globe,
  },
  {
    id: "marketing",
    href: "/marketing",
    label: "Marketing Studio",
    short: "Get it noticed",
    detail:
      "Pick the channels that fit and get the posts, ad copy, video script and email sequence written for them.",
    icon: Megaphone,
  },
  {
    id: "assistant",
    href: "/assistant",
    label: "Business Assistant",
    short: "Ask anything",
    detail:
      "Bring a real problem — pricing, a stuck launch, a slow month — and get a concrete next move.",
    icon: Brain,
  },
  {
    id: "learning",
    href: "/learning",
    label: "Learning Center",
    short: "Learn the craft",
    detail:
      "Short lessons you can act on the same day, with your progress tracked against your account.",
    icon: GraduationCap,
  },
];

/**
 * The interactive walkthrough.
 *
 * Each tool lights up in turn, and the person can click any of them to jump
 * straight to it. Nothing is simulated: every card opens the real tool.
 */
export function ToolTour({
  onFinish,
  isFinishing,
}: {
  onFinish: () => void;
  isFinishing?: boolean;
}) {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const reduceMotion = useReducedMotion();
  const timer = useRef<number | null>(null);

  useEffect(() => {
    if (paused || reduceMotion) return;
    timer.current = window.setTimeout(() => {
      setActive((current) => (current + 1) % TOOL_TOUR.length);
    }, 3200);
    return () => {
      if (timer.current) window.clearTimeout(timer.current);
    };
  }, [active, paused, reduceMotion]);

  const step = TOOL_TOUR[active];
  const Icon = step.icon;

  return (
    <div className="space-y-6">
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        {TOOL_TOUR.map((tool, index) => {
          const isActive = index === active;
          const ToolIcon = tool.icon;
          return (
            <motion.button
              key={tool.id}
              type="button"
              onClick={() => {
                setActive(index);
                setPaused(true);
              }}
              onMouseEnter={() => setPaused(true)}
              className={cn(
                "tool-card group relative overflow-hidden rounded-xl border p-4 text-left",
                isActive
                  ? "border-ice/50 bg-ice/10"
                  : "border-border bg-card/60 hover:border-ice/25",
              )}
              animate={
                reduceMotion
                  ? undefined
                  : {
                      scale: isActive ? 1.02 : 1,
                      opacity: isActive ? 1 : 0.72,
                    }
              }
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              aria-pressed={isActive}
            >
              <span className="flex items-center gap-2">
                <span
                  className={cn(
                    "grid h-8 w-8 place-items-center rounded-lg transition-colors",
                    isActive
                      ? "bg-ice/20 text-ice-800"
                      : "bg-ice-50 text-muted-foreground",
                  )}
                >
                  <ToolIcon className="h-4 w-4" aria-hidden />
                </span>
                <span className="text-xs font-medium uppercase tracking-[0.14em] text-muted-foreground">
                  {String(index + 1).padStart(2, "0")}
                </span>
              </span>
              <span className="mt-3 block text-sm font-medium">{tool.label}</span>
              <span className="mt-0.5 block text-xs text-muted-foreground">
                {tool.short}
              </span>
            </motion.button>
          );
        })}
      </div>

      <motion.div
        key={step.id}
        initial={reduceMotion ? false : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        className="ws-block rounded-2xl border border-ice/25 bg-ice/[0.07] p-5"
      >
        <p className="flex items-center gap-2 text-xs font-medium uppercase tracking-[0.14em] text-ice-800">
          <Icon className="h-3.5 w-3.5" aria-hidden />
          {step.label}
        </p>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{step.detail}</p>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <Button asChild size="sm" className="pressable-lift rounded-lg">
            <Link href={step.href}>Open {step.label}</Link>
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="rounded-lg"
            onClick={() => setPaused((value) => !value)}
          >
            {paused ? "Resume the tour" : "Pause the tour"}
          </Button>
        </div>
      </motion.div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-1.5" aria-hidden>
          {TOOL_TOUR.map((tool, index) => (
            <span
              key={tool.id}
              className={cn(
                "h-1.5 rounded-full transition-all",
                index === active ? "w-8 bg-ice" : "w-3 bg-ice-200",
              )}
            />
          ))}
        </div>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            className="rounded-lg"
            onClick={() => setActive((current) => (current + 1) % TOOL_TOUR.length)}
          >
            Next tool
          </Button>
          <Button
            type="button"
            className="pressable-lift rounded-lg"
            onClick={onFinish}
            disabled={isFinishing}
          >
            {isFinishing ? "Opening your workspace…" : "Open my dashboard"}
          </Button>
        </div>
      </div>
    </div>
  );
}
