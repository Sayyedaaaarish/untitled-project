"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { postAiStream, type AiStreamEvent } from "./client-api";

export type AiStage = {
  id: string;
  label: string;
  status: "running" | "done";
};

export type AiTaskStatus = "idle" | "running" | "done" | "error";

/**
 * Drives one AI generation from the browser.
 *
 * The stage list is built from the events the server actually sends, so every
 * line in the progress panel corresponds to work that really happened.
 */
export function useAiTask<T>() {
  const [status, setStatus] = useState<AiTaskStatus>("idle");
  const [stages, setStages] = useState<AiStage[]>([]);
  const [result, setResult] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const startedAt = useRef<number | null>(null);

  useEffect(() => {
    if (status !== "running") return;
    const timer = window.setInterval(() => {
      if (startedAt.current) {
        setElapsed(Math.round((Date.now() - startedAt.current) / 1000));
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, [status]);

  const applyEvent = useCallback((event: AiStreamEvent) => {
    if (event.type !== "stage") return;
    setStages((prev) => {
      const index = prev.findIndex((stage) => stage.id === event.id);
      if (index === -1) {
        return [
          ...prev.map((stage) =>
            stage.status === "running" ? { ...stage, status: "done" as const } : stage,
          ),
          { id: event.id, label: event.label, status: event.status },
        ];
      }
      return prev.map((stage, i) =>
        i === index
          ? { ...stage, label: event.label, status: event.status }
          : stage.status === "running" && i < index
            ? { ...stage, status: "done" as const }
            : stage,
      );
    });
  }, []);

  const run = useCallback(
    async (url: string, body: unknown): Promise<T | undefined> => {
      setStatus("running");
      setStages([]);
      setError(null);
      setResult(null);
      setElapsed(0);
      startedAt.current = Date.now();

      const { data, error: apiError } = await postAiStream<T>(url, body, applyEvent);

      if (apiError) {
        setError(apiError);
        setStatus("error");
        return undefined;
      }

      setResult(data ?? null);
      setStatus("done");
      return data;
    },
    [applyEvent],
  );

  const reset = useCallback(() => {
    setStatus("idle");
    setStages([]);
    setResult(null);
    setError(null);
    setElapsed(0);
    startedAt.current = null;
  }, []);

  return {
    status,
    stages,
    result,
    error,
    elapsed,
    running: status === "running",
    run,
    reset,
    setError,
  };
}
