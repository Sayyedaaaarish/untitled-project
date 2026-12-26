import "server-only";

import { AiProviderError, isCancellation } from "./ai-errors";
import { aiLogger, newRequestId } from "./ai-log";
import { callProvider, providerConfig, type ProviderCall } from "./ai-provider";
import { acquireSlot, pushCooldown } from "./ai-scheduler";
import {
  estimateSchemaSize,
  extractJson,
  renderSchema,
  splitSchema,
  validateAgainstSchema,
  type JsonSchema,
} from "./ai-schema";

export type { JsonSchema };
export { AiProviderError, aiErrorStatus } from "./ai-errors";

export type AiOptions = {
  system: string;
  prompt: string;
  schema?: JsonSchema;
  temperature?: number;
  maxTokens?: number;
  /** Names the feature in the logs. */
  feature?: string;
  /** Called when the provider asks us to wait before the next attempt. */
  onWait?: (seconds: number) => void;
  /** Aborts the request when the browser goes away. */
  signal?: AbortSignal;
};

/** How many times one provider call may be retried. */
const MAX_ATTEMPTS = 3;
/** How many times the model may be asked to fix its own answer. */
const MAX_REPAIRS = 2;
const BASE_BACKOFF_MS = 1500;
const MAX_BACKOFF_MS = 20_000;
/** The longest a provider asked us to wait is honoured, up to this bound. */
const MAX_PROVIDER_WAIT_MS = 60_000;

/**
 * Waits before another attempt, with a growing gap and a little jitter so
 * two users who fail at the same time do not retry in lockstep.
 */
async function backoff(attempt: number, retryAfterSeconds?: number): Promise<number> {
  // When the provider says how long to wait, that number is the truth and is
  // used as given. Waiting less just spends another call being turned away.
  if (retryAfterSeconds && retryAfterSeconds > 0) {
    return Math.min(retryAfterSeconds * 1000, MAX_PROVIDER_WAIT_MS);
  }
  const base = Math.min(BASE_BACKOFF_MS * 2 ** attempt, MAX_BACKOFF_MS);
  return base + Math.floor(Math.random() * 500);
}

/**
 * Makes one provider call, holding the shared slot so the free tier is not
 * hammered.
 */
async function requestOnce(
  options: AiOptions,
  requestId: string,
): Promise<ProviderCall> {
  const release = await acquireSlot();
  try {
    const { provider, model } = providerConfig();
    return await callProvider({
      system: options.system,
      prompt: options.prompt,
      schema: options.schema,
      temperature: options.temperature,
      maxTokens: options.maxTokens,
      requestId,
      feature: options.feature ?? "unknown",
      signal: options.signal,
    });
  } finally {
    release();
  }
}

/**
 * Makes a provider call, retrying only when trying again can help.
 *
 * A rate limit, a server fault and a timeout are worth another attempt. A
 * rejected request is not, so it fails straight away rather than burning the
 * user's allowance.
 */
async function callWithRetries(
  options: AiOptions,
  requestId: string,
): Promise<{ call: ProviderCall; attempts: number }> {
  let lastError: AiProviderError | undefined;
  let attempts = 0;

  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt += 1) {
    attempts += 1;
    try {
      return { call: await requestOnce(options, requestId), attempts };
    } catch (error) {
      if (isCancellation(error)) throw error;
      const failure =
        error instanceof AiProviderError
          ? error
          : new AiProviderError("AI_UNKNOWN", { detail: "The AI provider could not be reached." });
      lastError = failure;

      if (!failure.retryable || attempt === MAX_ATTEMPTS - 1) break;

      // The provider tells us how long to wait. When it names its own rate
      // limit, every later call waits too, not just this one.
      const waitSeconds = failure.retryAfterSeconds;
      if (waitSeconds) pushCooldown(waitSeconds);

      const waitMs = await backoff(attempt, failure.retryAfterSeconds);
      options.onWait?.(Math.ceil(waitMs / 1000));
      await new Promise((resolve) => setTimeout(resolve, waitMs));
    }
  }

  if (lastError) {
    throw new AiProviderError(lastError.code, {
      detail: lastError.detail,
      retryable: lastError.retryable,
      retryAfterSeconds: lastError.retryAfterSeconds,
      requestId: lastError.requestId,
      attempts,
      cause: lastError,
    });
  }
  throw new AiProviderError("AI_UNKNOWN", { attempts });
}

/**
 * Generates plain text.
 *
 * This is the single entry point every AI feature uses, so timeouts, retries
 * and error shapes behave the same everywhere.
 */
export async function generateText(options: AiOptions): Promise<string> {
  const requestId = newRequestId();
  const { provider, model } = providerConfig();
  const logger = aiLogger({
    requestId,
    feature: options.feature ?? "unknown",
    provider,
    model,
  });

  const { call, attempts } = await callWithRetries(options, requestId);

  if (!call.content.trim()) {
    logger.failure("provider_error", { attempts, resultChars: 0, errorCode: "AI_EMPTY_RESPONSE" });
    throw new AiProviderError("AI_EMPTY_RESPONSE", { requestId });
  }

  logger.success({
    attempts,
    promptChars: options.prompt.length,
    resultChars: call.content.length,
    promptTokens: call.promptTokens,
    completionTokens: call.completionTokens,
  });

  return call.content;
}

/**
 * The instruction that makes a model answer with one usable JSON object.
 *
 * The schema is written out in full. A model that only knows the key names
 * in prose invents its own, and the answer then fails validation for
 * reasons the user could never see.
 */
function jsonInstruction(schema: JsonSchema): string {
  const size = estimateSchemaSize(schema);
  const budget = Math.max(1200, Math.min(size * 6, 9000));
  return [
    "Reply with one JSON object and nothing else. No prose, no markdown, no code fences.",
    "The object must have exactly these keys, with these exact names and shapes:",
    renderSchema(schema),
    `Keep the whole object under ${budget} characters. Keep every value short and specific.`,
    "Every key listed as required must be present. Use a string, a list or an object exactly as described.",
  ].join("\n");
}

/** The shape of a schema node, as far as the pipeline needs to know. */
type SchemaShape = {
  required: string[];
  properties: Record<string, unknown>;
};

/** The top level keys a schema demands. */
function requiredKeys(schema: JsonSchema): string[] {
  const node = schema as { required?: unknown; properties?: unknown };
  if (!Array.isArray(node.required)) return [];
  return node.required.filter((key): key is string => typeof key === "string");
}

/** The top level property map of a schema. */
function schemaProperties(schema: JsonSchema): Record<string, unknown> {
  const node = schema as { properties?: unknown };
  if (!node.properties || typeof node.properties !== "object") return {};
  return node.properties as Record<string, unknown>;
}

/**
 * Generates an object that matches a schema.
 *
 * The answer is checked against the schema before it is returned. If it does
 * not match, the model is asked to repair the specific parts that are wrong
 * rather than to write the whole thing again. If the answer was cut off, the
 * object is asked for in parts and stitched back together.
 *
 * A result that never validates is an error. A partial result is never
 * returned as if it were complete.
 */
export async function generateJson<T>(options: AiOptions): Promise<T> {
  const schema = options.schema;
  if (!schema) {
    throw new AiProviderError("AI_SCHEMA_INVALID", {
      detail: "No schema was given for this request.",
    });
  }

  const requestId = newRequestId();
  const { provider, model } = providerConfig();
  const logger = aiLogger({
    requestId,
    feature: options.feature ?? "unknown",
    provider,
    model,
  });

  const system = `${options.system}\n\n${jsonInstruction(schema)}`;
  const base: AiOptions = { ...options, system, schema };

  const shape: SchemaShape = {
    required: requiredKeys(schema),
    properties: schemaProperties(schema),
  };

  let attempts = 0;
  let lastIssues: string[] = [];
  let lastRaw = "";
  let repairKind: "shape" | "not-json" | null = null;

  for (let round = 0; round <= MAX_REPAIRS; round += 1) {
    const prompt =
      repairKind === "not-json"
        ? [
            options.prompt,
            "",
            "Your previous answer was not valid JSON.",
            "Reply with the JSON object only, with no prose and no code fences.",
            "Make it shorter so it fits in one answer.",
            "",
            "Your previous answer:",
            lastRaw.slice(0, 4000),
          ].join("\n")
        : repairKind === "shape"
          ? [
              options.prompt,
              "",
              "Your previous answer did not match the required shape. These fields were wrong or missing:",
              lastIssues.slice(0, 12).join(", "),
              "",
              "Return the complete JSON object again with every required key present and correctly typed.",
              "Keep it short enough to finish in one answer.",
              "",
              "Your previous answer:",
              lastRaw.slice(0, 6000),
            ].join("\n")
          : options.prompt;

    let call: ProviderCall;
    try {
      const result = await callWithRetries({ ...base, prompt, temperature: round === 0 ? options.temperature : 0 }, requestId);
      call = result.call;
      attempts += result.attempts;
    } catch (error) {
      const failure = error instanceof AiProviderError ? error : undefined;
      logger.failure(logOutcomeFor(failure?.code), {
        attempts: failure?.attempts ?? attempts,
        promptChars: options.prompt.length,
        errorCode: failure?.code,
        detail: failure?.detail,
      });
      throw error;
    }

    lastRaw = call.content;

    // An empty answer is not a shape problem, and asking the model to repair
    // an empty answer would only spend the user's allowance for nothing.
    if (!call.content.trim()) {
      logger.failure("provider_error", {
        attempts,
        promptChars: options.prompt.length,
        resultChars: 0,
        errorCode: "AI_EMPTY_RESPONSE",
      });
      throw new AiProviderError("AI_EMPTY_RESPONSE", { requestId });
    }

    const extracted = extractJson(call.content);

    if (
      extracted.value &&
      typeof extracted.value === "object" &&
      !Array.isArray(extracted.value)
    ) {
      const issues = validateAgainstSchema(extracted.value, schema);
      const errors = issues.filter((issue) => issue.severity === "error");

      if (errors.length === 0) {
        logger.success({
          attempts,
          promptChars: options.prompt.length,
          resultChars: call.content.length,
          promptTokens: call.promptTokens,
          completionTokens: call.completionTokens,
          issueCount: issues.length,
        });
        return extracted.value as T;
      }

      lastIssues = errors.map((issue) => `${issue.path}: ${issue.message}`);
      repairKind = "shape";
    } else {
      lastIssues = ["the answer was not a JSON object"];
      repairKind = "not-json";
    }

    // The answer was cut off part way through. Asking for the object in
    // parts is more reliable than asking for the same big answer again.
    if (extracted.truncated) {
      const recovered = await recoverByParts(base, shape, requestId, logger);
      if (recovered) {
        logger.success({
          attempts,
          promptChars: options.prompt.length,
          resultChars: JSON.stringify(recovered).length,
        });
        return recovered as T;
      }
    }

    // The answer came back but does not match the shape. One targeted
    // repair is worth a try, and it is told exactly what was wrong.
    if (round === MAX_REPAIRS) break;
  }

  logger.failure(lastIssues.some((issue) => issue.includes("not a JSON object")) ? "invalid_request" : "schema_invalid", {
    attempts,
    promptChars: options.prompt.length,
    resultChars: lastRaw.length,
    issueCount: lastIssues.length,
    errorCode: "AI_SCHEMA_INVALID",
  });

  throw new AiProviderError("AI_SCHEMA_INVALID", { requestId });
}

/** Maps an error code onto the outcome label used in the logs. */
function logOutcomeFor(code?: string): "rate_limited" | "timeout" | "cancelled" | "provider_error" {
  if (code === "AI_RATE_LIMITED") return "rate_limited";
  if (code === "AI_TIMEOUT") return "timeout";
  if (code === "AI_CANCELLED") return "cancelled";
  return "provider_error";
}

/**
 * Asks for the object in parts and joins the answers.
 *
 * This is the recovery for an answer that was too long to finish in one
 * go. Each part is small enough to come back whole, and the parts are
 * joined only when every one of them is valid.
 */
async function recoverByParts<T>(
  options: AiOptions,
  shape: SchemaShape,
  requestId: string,
  logger: ReturnType<typeof aiLogger>,
): Promise<T | null> {
  const groups = splitSchema(
    { type: "object", properties: shape.properties, required: shape.required },
    2,
  );
  if (groups.length < 2) return null;

  const merged: Record<string, unknown> = {};

  for (const group of groups) {
    let call: ProviderCall;
    try {
      const result = await callWithRetries(
        {
          ...options,
          schema: group.schema,
          system: `${options.system}\n\n${jsonInstruction(group.schema)}\n\nAnswer only these keys: ${group.keys.join(", ")}.`,
        },
        requestId,
      );
      call = result.call;
    } catch {
      return null;
    }

    const extracted = extractJson(call.content);
    if (!extracted.value || typeof extracted.value !== "object" || Array.isArray(extracted.value)) {
      return null;
    }
    const issues = validateAgainstSchema(extracted.value, group.schema).filter(
      (issue) => issue.severity === "error",
    );
    if (issues.length > 0) return null;

    Object.assign(merged, extracted.value as Record<string, unknown>);
  }

  const schema = { type: "object", properties: shape.properties, required: shape.required };
  const issues = validateAgainstSchema(merged, schema).filter((issue) => issue.severity === "error");
  if (issues.length > 0) return null;

  return merged as T;
}
