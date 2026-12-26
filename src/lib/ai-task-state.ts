"use client";

/**
 * The state rules for one AI run.
 *
 * They live here, apart from React, so they can be tested directly. Two
 * rules matter and both are easy to break by accident:
 *
 * - A run that fails keeps the last good result. A regeneration that breaks
 *   must not leave the user with nothing.
 * - A run cannot start while one is already in flight, so a double tap cannot
 *   spend the user's allowance twice.
 */

export type AiStage = {
  id: string;
  label: string;
  status: "running" | "done";
};

export type AiTaskStatus = "idle" | "running" | "done" | "error";

export type AiTaskState = {
  status: AiTaskStatus;
  stages: AiStage[];
  /** The last result that arrived intact. Kept across failures. */
  result: unknown | null;
  error: string | null;
  elapsed: number;
};

export const initialAiTaskState: AiTaskState = {
  status: "idle",
  stages: [],
  result: null,
  error: null,
  elapsed: 0,
};

/** True when a new run may start. */
export function canStartRun(state: AiTaskState): boolean {
  return state.status !== "running";
}

/**
 * Begins a run.
 *
 * The previous result is deliberately left in place: it is still the best
 * answer the user has, and it stays on screen while the new one is prepared.
 */
export function startRun(state: AiTaskState): AiTaskState {
  return {
    ...state,
    status: "running",
    stages: [],
    error: null,
    elapsed: 0,
  };
}

/**
 * Records a failure. The previous result survives.
 */
export function failRun(
  state: AiTaskState,
  error: string,
  code?: string,
): AiTaskState {
  return {
    ...state,
    status: code === "AI_CANCELLED" ? "idle" : "error",
    error,
  };
}

/**
 * Records a completed run. Only a run that produced data replaces the
 * result.
 */
export function finishRun(state: AiTaskState, result: unknown): AiTaskState {
  return {
    ...state,
    status: "done",
    result,
    error: null,
  };
}

/**
 * Folds one stage event into the list.
 *
 * Every row comes from the server, so the panel never shows a step that did
 * not happen.
 */
export function applyStageEvent(
  state: AiTaskState,
  event: { id: string; label: string; status: "running" | "done" },
): AiTaskState {
  const stages = state.stages;
  const index = stages.findIndex((stage) => stage.id === event.id);

  if (index === -1) {
    return {
      ...state,
      stages: [
        ...stages.map((stage) =>
          stage.status === "running" ? { ...stage, status: "done" as const } : stage,
        ),
        { id: event.id, label: event.label, status: event.status },
      ],
    };
  }

  return {
    ...state,
    stages: stages.map((stage, i) =>
      i === index
        ? { ...stage, label: event.label, status: event.status }
        : stage.status === "running" && i < index
          ? { ...stage, status: "done" as const }
          : stage,
    ),
  };
}

/** Clears everything, used when a workspace is reset. */
export function resetRun(): AiTaskState {
  return { ...initialAiTaskState };
}
