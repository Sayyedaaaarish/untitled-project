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

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      let closed = false;

      const send = (event: AiStreamEvent) => {
        if (closed) return;
        controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
      };

      const writer: AiStreamWriter = {
        stage: (id, label, status) => send({ type: "stage", id, label, status }),
        result: (data) => {
          if (closed) return;
          closed = true;
          send({ type: "result", data });
          controller.close();
        },
        error: (message, code) => {
          if (closed) return;
          closed = true;
          send({ type: "error", message, code });
          controller.close();
        },
      };

      try {
        const data = await run(writer);
        if (!closed) writer.result(data);
      } catch (error) {
        const described = describeAiError(error);
        writer.error(described.message, described.code);
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "application/x-ndjson; charset=utf-8",
      "Cache-Control": "no-store, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
