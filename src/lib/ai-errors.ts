/**
 * The failure taxonomy for every AI call.
 *
 * A user never sees a raw provider message or a stack trace. Every failure
 * leaves this module as one of these codes, and each code carries a plain
 * sentence that can be shown to the user as it is.
 *
 * The rule is simple: `error.message` is always safe to show. The internal
 * detail, which can name the provider and the reason it gave, lives in
 * `error.detail` and is only written to the server log.
 */

export type AiErrorCode =
  | "AI_TIMEOUT"
  | "AI_RATE_LIMITED"
  | "AI_TRUNCATED"
  | "AI_SCHEMA_INVALID"
  | "AI_PROVIDER_DOWN"
  | "AI_EMPTY_RESPONSE"
  | "AI_AUTH_FAILED"
  | "AI_CANCELLED"
  | "AI_UNKNOWN";

/**
 * The sentence shown to the user for each failure.
 *
 * Every one of them says that the work already saved is safe, because that is
 * true: a failed generation never overwrites a stored result.
 */
export const AI_ERROR_MESSAGES: Record<AiErrorCode, string> = {
  AI_TIMEOUT:
    "We couldn't finish your request in time. Your previous work is safe. Please try again.",
  AI_RATE_LIMITED:
    "Our AI service is busy right now. Your previous work is safe. Please try again in a moment.",
  AI_TRUNCATED:
    "Your result was interrupted before it was complete. Your previous work is safe. Please try again.",
  AI_SCHEMA_INVALID:
    "We couldn't complete your request. Your previous work is safe. Please try again.",
  AI_PROVIDER_DOWN:
    "Our AI service is temporarily unavailable. Your previous work is safe. Please try again shortly.",
  AI_EMPTY_RESPONSE:
    "The AI returned an empty answer. Your previous work is safe. Please try again.",
  AI_AUTH_FAILED:
    "Our AI service is not configured correctly right now. Please try again shortly.",
  AI_CANCELLED: "Generation was cancelled.",
  AI_UNKNOWN:
    "We couldn't complete your request. Your previous work is safe. Please try again.",
};

export class AiProviderError extends Error {
  readonly code: AiErrorCode;
  readonly retryable: boolean;
  readonly retryAfterSeconds?: number;
  readonly requestId?: string;
  /** How many provider calls were made before this failure. */
  readonly attempts?: number;
  /**
   * The internal reason, for the server log only.
   *
   * It is never sent to the browser.
   */
  readonly detail?: string;

  constructor(
    code: AiErrorCode,
    options: {
      /** Internal reason. The user still sees the sentence for the code. */
      detail?: string;
      retryable?: boolean;
      retryAfterSeconds?: number;
      requestId?: string;
      attempts?: number;
      cause?: unknown;
    } = {},
  ) {
    super(AI_ERROR_MESSAGES[code], { cause: options.cause });
    this.name = "AiProviderError";
    this.code = code;
    this.retryable = options.retryable ?? false;
    this.retryAfterSeconds = options.retryAfterSeconds;
    this.requestId = options.requestId;
    this.attempts = options.attempts;
    this.detail = options.detail;
  }

  /** The sentence to show the user. The same as the message. */
  get userMessage(): string {
    return AI_ERROR_MESSAGES[this.code];
  }
}

/**
 * The HTTP status that matches each failure.
 *
 * A rate limit is the caller's problem and comes back as 429, a timeout as
 * 504, and everything else as a service problem.
 */
export function aiErrorStatus(code: AiErrorCode): number {
  switch (code) {
    case "AI_RATE_LIMITED":
      return 429;
    case "AI_TIMEOUT":
      return 504;
    case "AI_CANCELLED":
      return 499;
    case "AI_AUTH_FAILED":
    case "AI_PROVIDER_DOWN":
      return 503;
    case "AI_TRUNCATED":
    case "AI_SCHEMA_INVALID":
    case "AI_EMPTY_RESPONSE":
    case "AI_UNKNOWN":
      return 502;
  }
}

/**
 * True when the error was caused by the caller going away rather than by the
 * AI itself. Cancelled work must not be retried.
 */
export function isCancellation(error: unknown): boolean {
  if (error instanceof AiProviderError) return error.code === "AI_CANCELLED";
  if (error instanceof DOMException) return error.name === "AbortError";
  return (
    typeof error === "object" &&
    error !== null &&
    "name" in error &&
    (error as { name?: string }).name === "AbortError"
  );
}
