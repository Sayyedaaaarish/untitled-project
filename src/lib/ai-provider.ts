import "server-only";

import { AiProviderError } from "./ai-errors";
import { newRequestId } from "./ai-log";
import { advertisedIntervalSeconds, learnIntervalSeconds } from "./ai-scheduler";

/**
 * The one place that talks to the AI provider.
 *
 * Everything above this file works with plain text and JSON. Everything
 * below it deals with HTTP, timeouts, rate limits and the provider's own
 * error shapes.
 */

export type ProviderName = "openai" | "pollinations";

export type ProviderCall = {
  provider: ProviderName;
  model: string;
  /** The text the provider returned. */
  content: string;
  /** The provider's own reason it stopped, for example `stop` or `length`. */
  finishReason: string;
  promptTokens?: number;
  completionTokens?: number;
};

export type ProviderRequest = {
  system: string;
  prompt: string;
  /** The schema the answer must match, when a structured answer is wanted. */
  schema?: Record<string, unknown>;
  temperature?: number;
  maxTokens?: number;
  requestId: string;
  feature: string;
  /** Aborts the call when the browser goes away. */
  signal?: AbortSignal;
};

const DEFAULT_POLLINATIONS_URL = "https://text.pollinations.ai/openai";
const DEFAULT_POLLINATIONS_MODEL = "openai-fast";
const DEFAULT_OPENAI_MODEL = "gpt-4o-mini";
const DEFAULT_TIMEOUT_MS = 120_000;

/**
 * How long one provider call may take.
 *
 * The default is generous because a long structured answer is a normal thing
 * for this app to ask for, but it is not open ended: a call that hangs must
 * fail so the user sees an error and can retry, rather than waiting forever.
 */
function timeoutMs(): number {
  const raw = process.env.AI_TIMEOUT_MS;
  const parsed = raw ? Number.parseInt(raw, 10) : Number.NaN;
  if (Number.isFinite(parsed) && parsed > 0) return parsed;
  return DEFAULT_TIMEOUT_MS;
}

/**
 * Reads an environment variable, treating an empty value as unset.
 *
 * `??` is not enough here: an empty string in a `.env` file is a value, and
 * an empty model name makes the provider reject every request.
 */
function envValue(name: string): string | undefined {
  const value = process.env[name];
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  return trimmed ? trimmed : undefined;
}

/** True when the deployment has a key that lifts the free tier's limits. */
export function hasProviderKey(): boolean {
  return Boolean(envValue("OPENAI_API_KEY") || envValue("POLLINATIONS_API_KEY"));
}

/** The provider and model this deployment uses. */
export function providerConfig(): { provider: ProviderName; model: string } {
  if (envValue("OPENAI_API_KEY")) {
    return {
      provider: "openai",
      model: envValue("OPENAI_MODEL") ?? DEFAULT_OPENAI_MODEL,
    };
  }
  return {
    provider: "pollinations",
    model: envValue("POLLINATIONS_MODEL") ?? DEFAULT_POLLINATIONS_MODEL,
  };
}

function timeoutSignal(ms: number): AbortSignal {
  return AbortSignal.timeout(ms);
}

/** Combines the caller's signal with the timeout, so either can stop it. */
function combinedSignal(timeoutMs: number, external?: AbortSignal): AbortSignal {
  const timeout = timeoutSignal(timeoutMs);
  if (!external) return timeout;
  return AbortSignal.any([timeout, external]);
}

/** Reads the provider's own "retry after Ns" hint. */
function parseRetryAfter(detail: string): number | undefined {
  const match = detail.match(/retry after (\d+)s/i);
  if (match) return Number.parseInt(match[1], 10);
  return undefined;
}

function isAbort(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "name" in error &&
    (error as { name?: string }).name === "AbortError"
  );
}

type RawResponse = {
  content: string;
  finishReason: string;
  promptTokens?: number;
  completionTokens?: number;
};

function readResponse(payload: unknown): RawResponse {
  const data = payload as {
    choices?: {
      message?: { content?: unknown };
      finish_reason?: string;
    }[];
    usage?: { prompt_tokens?: number; completion_tokens?: number };
  };
  const choice = data?.choices?.[0];
  const raw = choice?.message?.content;

  // Some providers answer with the content as a list of parts.
  let content = "";
  if (typeof raw === "string") content = raw;
  else if (Array.isArray(raw)) {
    content = raw
      .map((part) =>
        part && typeof part === "object" && "text" in part
          ? String((part as { text?: unknown }).text ?? "")
          : "",
      )
      .join("");
  }

  return {
    content,
    finishReason: choice?.finish_reason ?? "stop",
    promptTokens: data?.usage?.prompt_tokens,
    completionTokens: data?.usage?.completion_tokens,
  };
}

async function callOpenAi(request: ProviderRequest, model: string): Promise<RawResponse> {
  const body: Record<string, unknown> = {
    model,
    messages: [
      { role: "system", content: request.system },
      { role: "user", content: request.prompt },
    ],
    temperature: request.temperature ?? 0.7,
    max_tokens: request.maxTokens ?? 4096,
  };
  if (request.schema) {
    body.response_format = {
      type: "json_schema",
      json_schema: { name: "response", schema: request.schema, strict: false },
    };
  }

  const res = await fetch(envValue("OPENAI_BASE_URL") ?? "https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${envValue("OPENAI_API_KEY")}`,
    },
    body: JSON.stringify(body),
    signal: combinedSignal(timeoutMs(), request.signal),
  });

  if (!res.ok) {
    const detail = await res.text();
    throw classifyHttpError(res.status, detail, request.requestId);
  }
  return readResponse(await res.json());
}

/**
 * Calls the provider's own structured output mode.
 *
 * The free endpoint accepts it, and when it does the model answers with the
 * right key names instead of guessing them.
 */
async function callPollinations(
  request: ProviderRequest,
  model: string,
): Promise<RawResponse> {
  const url = envValue("AI_PROVIDER_URL") ?? DEFAULT_POLLINATIONS_URL;
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  const key = envValue("POLLINATIONS_API_KEY");
  if (key) headers.Authorization = `Bearer ${key}`;

  const body: Record<string, unknown> = {
    model,
    messages: [
      { role: "system", content: request.system },
      { role: "user", content: request.prompt },
    ],
    temperature: request.temperature ?? 0.7,
    max_tokens: request.maxTokens ?? 4096,
  };
  if (request.schema) {
    body.response_format = {
      type: "json_schema",
      json_schema: { name: "response", schema: request.schema, strict: false },
    };
  }

  const res = await fetch(url, {
    method: "POST",
    headers,
    body: JSON.stringify(body),
    signal: combinedSignal(timeoutMs(), request.signal),
  });

  if (!res.ok) {
    const detail = await res.text();
    throw classifyHttpError(res.status, detail, request.requestId);
  }

  const payload = await res.json().catch(() => null);
  if (!payload) {
    throw new AiProviderError("AI_PROVIDER_DOWN", {
      detail: "The AI provider returned an unreadable response.",
      retryable: true,
      requestId: request.requestId,
    });
  }
  return readResponse(payload);
}

/**
 * Turns an HTTP failure into a classified error.
 *
 * The status decides whether trying again is sensible: a rate limit and a
 * server fault are worth another attempt, a rejected request is not.
 */
function classifyHttpError(
  status: number,
  detail: string,
  requestId: string,
): AiProviderError {
  const retryAfter = parseRetryAfter(detail);
  const rateLimited =
    status === 402 ||
    status === 429 ||
    detail.includes("FREE_LIMIT") ||
    detail.toLowerCase().includes("rate limit");
  const rejected = status === 400 || status === 404 || status === 422;
  const unauthorized = status === 401 || status === 403;

  if (unauthorized) {
    return new AiProviderError("AI_AUTH_FAILED", {
      detail: "The AI provider rejected the request credentials.",
      retryable: false,
      requestId,
    });
  }
  if (rejected) {
    return new AiProviderError("AI_PROVIDER_DOWN", {
      detail: "The AI provider rejected the request.",
      retryable: false,
      requestId,
    });
  }
  if (rateLimited) {
    // The provider states its own interval, for example "1 reply every 45
    // seconds per network". Learning it means the next call waits instead
    // of being turned away and wasted.
    const advertised = advertisedIntervalSeconds(detail);
    if (advertised) learnIntervalSeconds(detail);
    return new AiProviderError("AI_RATE_LIMITED", {
      detail: advertised
        ? `The AI provider allows one reply every ${advertised} seconds.`
        : "The AI provider is busy right now.",
      retryable: true,
      retryAfterSeconds: retryAfter ?? advertised,
      requestId,
    });
  }
  if (status >= 500) {
    return new AiProviderError("AI_PROVIDER_DOWN", {
      detail: "The AI provider could not complete that request.",
      retryable: true,
      requestId,
    });
  }
  return new AiProviderError("AI_UNKNOWN", {
    detail: "The AI provider could not complete that request.",
    retryable: false,
    requestId,
  });
}

/**
 * Makes one call to the provider.
 *
 * No retries happen here: the caller decides how many attempts are worth
 * making, so the retry budget stays in one place.
 */
export async function callProvider(request: ProviderRequest): Promise<ProviderCall> {
  const { provider, model } = providerConfig();

  try {
    const raw =
      provider === "openai"
        ? await callOpenAi(request, model)
        : await callPollinations(request, model);

    return {
      provider,
      model,
      content: raw.content,
      finishReason: raw.finishReason,
      promptTokens: raw.promptTokens,
      completionTokens: raw.completionTokens,
    };
  } catch (error) {
    if (error instanceof AiProviderError) throw error;
    if (isAbort(error)) {
      throw new AiProviderError("AI_CANCELLED", {
        detail: "The request was cancelled.",
        retryable: false,
        requestId: request.requestId,
      });
    }
    const isTimeout =
      typeof error === "object" &&
      error !== null &&
      "name" in error &&
      (error as { name?: string }).name === "TimeoutError";
    throw new AiProviderError(isTimeout ? "AI_TIMEOUT" : "AI_PROVIDER_DOWN", {
      detail: isTimeout
        ? "The AI provider took too long to answer."
        : "The AI provider could not be reached.",
      retryable: true,
      requestId: request.requestId,
      cause: error,
    });
  }
}

export { newRequestId };
