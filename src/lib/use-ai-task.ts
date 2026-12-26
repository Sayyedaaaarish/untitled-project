"use client";

import { useCallback, useEffect, useReducer, useRef } from "react";
import { postAiStream, type AiStreamEvent } from "./client-api";
import {
  applyStageEvent,
  canStartRun,
  failRun,
  finishRun,
  initialAiTaskState,
  resetRun,
  startRun,
  type AiStage,
  type AiTaskStatus,
} from "./ai-task-state";

export type { AiStage, AiTaskStatus };

/**
 * Drives one AI generation from the browser.
 *
 * The stage list is built from the events the server actually sends, so every
 * line in the progress panel corresponds to work that really happened.
 *
 * The rules themselves live in `ai-task-state` so they can be tested without
 * a browser: a failed run never clears the last good result, and a second run
 * cannot start while one is in flight.
 */
export function useAiTask<T>() {
  const [state, dispatch] = useReducer(
    (
      current: typeof initialAiTaskState,
      action:
        | { type: "start" }
        | { type: "fail"; error: string; code?: string }
        | { type: "finish"; result: unknown }
        | { type: "stage"; event: { id: string; label: string; status: "running" | "done" } }
        | { type: "reset" }
        | { type: "error"; message: string | null }
        | { type: "elapsed"; value: number },
    ) => {
      switch (action.type) {
        case "start":
          return startRun(current);
        case "fail":
          return failRun(current, action.error, action.code);
        case "finish":
          return finishRun(current, action.result);
        case "stage":
          return applyStageEvent(current, action.event);
        case "elapsed":
          return { ...current, elapsed: action.value };
        case "reset":
          return resetRun();
        case "error":
          return { ...current, error: action.message };
      }
    },
    initialAiTaskState,
  );

  const startedAt = useRef<number | null>(null);
  const controller = useRef<AbortController | null>(null);
  const inFlight = useRef(false);

  useEffect(() => {
    if (state.status !== "running") return;
    const timer = window.setInterval(() => {
      if (startedAt.current) {
        dispatch({
          type: "elapsed",
          value: Math.round((Date.now() - startedAt.current) / 1000),
        });
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, [state.status]);

  useEffect(() => {
    return () => {
      controller.current?.abort();
    };
  }, []);

  const applyEvent = useCallback((event: AiStreamEvent) => {
    if (event.type !== "stage") return;
    dispatch({ type: "stage", event });
  }, []);

  const run = useCallback(
    async (url: string, body: unknown): Promise<T | undefined> => {
      if (inFlight.current) return undefined;
      inFlight.current = true;

      const abort = new AbortController();
      controller.current = abort;

      dispatch({ type: "start" });
      startedAt.current = Date.now();

      const { data, error: apiError, code } = await postAiStream<T>(
        url,
        body,
        applyEvent,
        abort.signal,
      );

      inFlight.current = false;
      controller.current = null;

      if (apiError) {
        // The previous result is deliberately left in place.
        dispatch({ type: "fail", error: apiError, code });
        return undefined;
      }

      dispatch({ type: "finish", result: data ?? null });
      return data;
    },
    [applyEvent],
  );

  /** Stops the run in progress. The server sees the same signal. */
  const cancel = useCallback(() => {
    controller.current?.abort();
  }, []);

  const reset = useCallback(() => {
    controller.current?.abort();
    inFlight.current = false;
    startedAt.current = null;
    dispatch({ type: "reset" });
  }, []);

  return {
    status: state.status,
    stages: state.stages,
    result: state.result as T | null,
    error: state.error,
    elapsed: state.elapsed,
    running: state.status === "running",
    canStart: canStartRun(state),
    run,
    cancel,
    reset,
    setError: (message: string | null) =>
      dispatch({ type: "error", message }),
  };
}
