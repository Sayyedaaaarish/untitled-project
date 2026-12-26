"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { AlertCircle, Check, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { AiStage } from "@/lib/use-ai-task";
import { cn } from "@/lib/utils";

/**
 * Shows the real work the server is doing.
 *
 * Every row comes from a stage event the API emitted, and the timer counts
 * actual elapsed seconds. Nothing here is simulated.
 */
export function ProgressPanel({
  stages,
  running,
  elapsed,
  error,
  onCancel,
  className,
}: {
  stages: AiStage[];
  running: boolean;
  elapsed: number;
  error?: string | null;
  onCancel?: () => void;
  className?: string;
}) {
  const reduceMotion = useReducedMotion();
  const completed = stages.filter((stage) => stage.status === "done").length;
  const current = stages.find((stage) => stage.status === "running");
  const waiting = running && elapsed >= 20;

  return (
    <motion.section
      initial={reduceMotion ? false : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      className={cn(
        "ws-progress surface relative overflow-hidden rounded-2xl border p-5 sm:p-6",
        className,
      )}
      aria-label="AI progress"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="ws-progress-pulse" aria-hidden />
          <h2 className="text-sm font-medium">
            {error
              ? "Generation stopped"
              : running
                ? current?.label ?? "Sending your brief to the AI"
                : "Generation complete"}
          </h2>
        </div>
        <span className="font-mono text-xs tabular-nums text-muted-foreground">
          {completed}/{stages.length || 0} steps · {elapsed}s
        </span>
      </div>

      <div className="mt-4 space-y-1" aria-live="polite">
        <AnimatePresence initial={false}>
          {stages.map((stage, index) => (
            <motion.div
              key={stage.id}
              initial={reduceMotion ? false : { opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3, delay: reduceMotion ? 0 : index * 0.04 }}
              className="ws-stage"
              data-status={stage.status}
            >
              <span className="ws-stage-mark" aria-hidden>
                {stage.status === "done" ? (
                  <Check className="h-3 w-3" />
                ) : (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                )}
              </span>
              <span className="text-sm">{stage.label}</span>
            </motion.div>
          ))}
        </AnimatePresence>

        {running && stages.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Working on your request…
          </p>
        ) : null}

        {waiting ? (
          <p className="text-sm text-muted-foreground">
            This may take a few minutes. We&apos;re working on your result.
          </p>
        ) : null}
      </div>

      {running ? (
        <div className="ws-progress-bar mt-4" aria-hidden>
          <span />
        </div>
      ) : null}

      {running && onCancel ? (
        <div className="mt-4">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="rounded-lg"
            onClick={onCancel}
          >
            Cancel
          </Button>
        </div>
      ) : null}

      {error ? (
        <p
          role="alert"
          className="mt-4 flex items-start gap-2 rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
          {error}
        </p>
      ) : null}
    </motion.section>
  );
}
