import "server-only";

/**
 * Server-side logging for the AI pipeline.
 *
 * Every entry carries the request id, the feature, the provider and model,
 * how long the call took, how many attempts it took and, on failure, which
 * category it fell into. That is what makes it possible to answer "which
 * feature is failing and why" without guessing.
 *
 * Prompts, answers and user content are never written here. Only sizes and
 * counts are recorded, so the log can be read safely.
 */

export type AiLogOutcome =
  | "success"
  | "schema_invalid"
  | "truncated"
  | "provider_error"
  | "rate_limited"
  | "timeout"
  | "cancelled"
  | "invalid_request";

export type AiLogEntry = {
  requestId: string;
  feature: string;
  provider: string;
  model: string;
  outcome: AiLogOutcome;
  attempts: number;
  durationMs: number;
  promptChars?: number;
  resultChars?: number;
  promptTokens?: number;
  completionTokens?: number;
  issueCount?: number;
  errorCode?: string;
  /**
   * The internal reason the provider gave.
   *
   * It is safe to log: it never contains a prompt, an answer or a secret.
   */
  detail?: string;
};

function write(entry: AiLogEntry) {
  const line = `[ai] ${JSON.stringify(entry)}`;
  if (entry.outcome === "success") console.log(line);
  else console.warn(line);
}

/** A logger that fills in the request id and feature for one call. */
export function aiLogger(input: {
  requestId: string;
  feature: string;
  provider: string;
  model: string;
}) {
  const startedAt = Date.now();
  return {
    success(details: Omit<AiLogEntry, "requestId" | "feature" | "provider" | "model" | "outcome" | "durationMs">) {
      write({
        ...input,
        outcome: "success",
        durationMs: Date.now() - startedAt,
        ...details,
      });
    },
    failure(
      outcome: Exclude<AiLogOutcome, "success">,
      details: Omit<AiLogEntry, "requestId" | "feature" | "provider" | "model" | "outcome" | "durationMs">,
    ) {
      write({
        ...input,
        outcome,
        durationMs: Date.now() - startedAt,
        ...details,
      });
    },
  };
}

/** A short, unique id for one generation request. */
export function newRequestId(): string {
  return crypto.randomUUID();
}
