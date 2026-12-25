import "server-only";

import { AiProviderError } from "./ai";
import { PlanLimitError } from "./limits";
import { UnauthorizedError, ValidationError } from "./api";

export type AiStageStatus = "running" | "done";

export type AiStreamEvent =
  | { type: "stage"; id: string; label: string; status: AiStageStatus }
  | { type: "result"; data: unknown }
  | { type: "error"; message: string; code?: string };

export type AiStreamWriter = {
  /** Reports a real unit of work the server has just started or finished. */
  stage: (id: string, label: string, status: AiStageStatus) => void;
  result: (data: unknown) => void;
  error: (message: string, code?: string) => void;
};

/**
 * Maps an error to the same message and code the JSON endpoints return, so a
 * streamed request fails exactly like a non-streamed one.
 */
export function describeAiError(error: unknown): { message: string; code?: string } {
  if (error instanceof UnauthorizedError) return { message: error.message };
  if (error instanceof PlanLimitError) return { message: error.message, code: "PLAN_LIMIT" };
  if (error instanceof ValidationError) return { message: error.message };
  if (error instanceof AiProviderError) {
    return { message: error.message, code: "AI_UNAVAILABLE" };
  }
  if (error instanceof Error) return { message: error.message };
  return { message: "Something went wrong. Please try again." };
}

/**
 * Runs an AI task and streams its real progress back to the browser as
 * newline-delimited JSON.
 *
 * Every event corresponds to work that actually happened on the server: a
 * stage is reported when a model call starts and when it returns. No timer,
 * percentage or step is invented.
 */
export function aiStreamResponse(
  run: (writer: AiStreamWriter) => Promise<unknown>,
): Response {
  const encoder = new TextEncoder();

  // A TransformStream is used rather than a bare ReadableStream: the route
  // handler returns long before the model answers, and writes that happen
  // after the response has been handed over are only guaranteed to reach the
  // browser through the transform's own queue.
  const { readable, writable } = new TransformStream<Uint8Array, Uint8Array>();
  const streamWriter = writable.getWriter();

  let finished = false;
  let pending: Promise<unknown> = Promise.resolve();

  const write = (event: AiStreamEvent) => {
    pending = pending
      .then(() =>
        streamWriter.write(encoder.encode(`${JSON.stringify(event)}\n`)),
      )
      .catch(() => undefined);
  };

  const writer: AiStreamWriter = {
    stage: (id, label, status) => {
      if (finished) return;
      write({ type: "stage", id, label, status });
    },
    result: (data) => {
      if (finished) return;
      finished = true;
      write({ type: "result", data });
    },
    error: (message, code) => {
      if (finished) return;
      finished = true;
      write({ type: "error", message, code });
    },
  };

  (async () => {
    try {
      const data = await run(writer);
      if (!finished) writer.result(data);
    } catch (error) {
      const described = describeAiError(error);
      writer.error(described.message, described.code);
    } finally {
      await pending;
      try {
        await streamWriter.close();
      } catch {
        /* the client already went away */
      }
    }
  })();

  return new Response(readable, {
    headers: {
      "Content-Type": "application/x-ndjson; charset=utf-8",
      "Cache-Control": "no-store, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
