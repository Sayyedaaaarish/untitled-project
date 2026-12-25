import "server-only";

export type JsonSchema = Record<string, unknown>;

export type AiOptions = {
  system: string;
  prompt: string;
  schema?: JsonSchema;
  temperature?: number;
  maxTokens?: number;
  /** Called when the provider asks us to wait before the next attempt. */
  onWait?: (seconds: number) => void;
};

const POLLINATIONS_URL =
  process.env.AI_PROVIDER_URL ?? "https://text.pollinations.ai/openai";
const DEFAULT_MODEL = "openai-fast";
const MAX_ATTEMPTS = 5;

export class AiProviderError extends Error {
  constructor(
    message: string,
    readonly retryable = true,
    readonly retryAfterSeconds?: number,
  ) {
    super(message);
    this.name = "AiProviderError";
  }
}

/** Reads the provider's own "retry after Ns" hint so we wait exactly as long as asked. */
function parseRetryAfter(detail: string): number | undefined {
  const match = detail.match(/Retry after (\d+)s/i);
  if (match) return Number.parseInt(match[1], 10);
  return undefined;
}

/**
 * The free AI endpoint serves one request per interval, so calls are serialised
 * and retried with backoff instead of failing the user immediately.
 */
let queue: Promise<unknown> = Promise.resolve();

function enqueue<T>(task: () => Promise<T>): Promise<T> {
  const run = queue.then(task, task);
  queue = run.catch(() => undefined);
  return run;
}

function extractJson(text: string): unknown | null {
  const trimmed = text.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/);
  const candidate = (fenced ? fenced[1] : trimmed).trim();
  if (!candidate) return null;

  const candidates = [candidate];
  const start = candidate.search(/[[{]/);
  if (start !== -1) {
    const end = Math.max(candidate.lastIndexOf("}"), candidate.lastIndexOf("]"));
    if (end > start) candidates.push(candidate.slice(start, end + 1));
  }

  for (const value of candidates) {
    try {
      return JSON.parse(value);
    } catch {
      continue;
    }
  }
  return null;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function callOpenAi(body: Record<string, unknown>): Promise<string> {
  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(120_000),
  });
  if (!res.ok) {
    const detail = await res.text();
    console.error("openai error", res.status, detail);
    throw new AiProviderError(
      res.status === 429
        ? "The AI provider is busy right now. Try again in a moment."
        : "The AI provider could not complete that request. Try again shortly.",
      res.status === 429 || res.status >= 500,
    );
  }
  const raw = await res.text();
  let data: { choices?: { message?: { content?: string } }[] };
  try {
    data = JSON.parse(raw) as typeof data;
  } catch {
    console.error("pollinations returned a non-JSON body", raw.slice(0, 300));
    throw new AiProviderError("The AI provider returned an unreadable response.");
  }
  const content = data.choices?.[0]?.message?.content;
  if (!content) throw new AiProviderError("The AI provider returned an empty response.");
  return content;
}

async function callPollinations(body: Record<string, unknown>): Promise<string> {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  const key = process.env.POLLINATIONS_API_KEY;
  if (key) headers.Authorization = `Bearer ${key}`;

  const res = await fetch(POLLINATIONS_URL, {
    method: "POST",
    headers,
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(120_000),
  });
  if (!res.ok) {
    const detail = await res.text();
    console.error("pollinations error", res.status, detail);
    const rateLimited =
      res.status === 402 ||
      res.status === 429 ||
      detail.includes("FREE_LIMIT") ||
      detail.includes("rate limit");
    const badModel = detail.includes("Invalid model or alias");
    throw new AiProviderError(
      rateLimited
        ? "The AI provider is serving requests slowly right now. It will keep trying and finish shortly, or you can add a POLLINATIONS_API_KEY to raise the limit."
        : badModel
          ? "The AI provider is not accepting free requests at the moment. It keeps trying for a few minutes, and an API key (POLLINATIONS_API_KEY or OPENAI_API_KEY) removes the limit entirely."
          : "The AI provider could not complete that request. Try again shortly.",
      // A model route the provider cannot resolve is often a short-lived
      // routing fault on their side, so it is worth another attempt.
      rateLimited || badModel || res.status >= 500,
      parseRetryAfter(detail),
    );
  }
  const data = (await res.json()) as {
    choices?: { message?: { content?: string } }[];
  };
  const content = data.choices?.[0]?.message?.content;
  if (!content) throw new AiProviderError("The AI provider returned an empty response.");
  return content;
}

/**
 * Calls the AI provider from the server only. The key never reaches the browser.
 * Falls back to the providerless endpoint when no key is configured.
 */
export async function generateText(options: AiOptions): Promise<string> {
  const messages = [
    { role: "system", content: options.system },
    { role: "user", content: options.prompt },
  ];
  const body: Record<string, unknown> = {
    model: process.env.OPENAI_MODEL ?? "gpt-4o-mini",
    messages,
    temperature: options.temperature ?? 0.7,
    max_tokens: options.maxTokens ?? 4096,
  };

  // Only OpenAI understands the strict JSON schema format. The free endpoint
  // routes the same request to a model alias it cannot resolve and answers
  // with an error, so there the schema is enforced by the prompt and by the
  // shape check that follows.
  const structured = process.env.OPENAI_API_KEY
    ? {
        response_format: {
          type: "json_schema",
          json_schema: { name: "response", schema: options.schema, strict: false },
        },
      }
    : {};

  return enqueue(async () => {
    let lastError: AiProviderError | undefined;
    for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
      try {
        if (process.env.OPENAI_API_KEY) {
          return await callOpenAi(options.schema ? { ...body, ...structured } : body);
        }
        // The free endpoint only accepts a model and messages: anything else
        // sends it down a model route it cannot resolve.
        return await callPollinations({
          model: process.env.POLLINATIONS_MODEL ?? DEFAULT_MODEL,
          messages,
        });
      } catch (error) {
        // A dropped connection or a timeout is worth one more try.
        lastError =
          error instanceof AiProviderError
            ? error
            : new AiProviderError(
                "The AI provider took too long to answer. Try again in a moment.",
                true,
              );
        const retryable = lastError.retryable;
        if (!retryable || attempt === MAX_ATTEMPTS - 1) break;
        const wait =
          error instanceof AiProviderError && error.retryAfterSeconds
            ? (error.retryAfterSeconds + 2) * 1000
            : 10000 * (attempt + 1);
        options.onWait?.(Math.round(wait / 1000));
        await sleep(wait);
      }
    }
    if (lastError instanceof AiProviderError) throw lastError;
    throw new AiProviderError("The AI provider could not complete that request.");
  });
}

type SchemaNode = {
  type?: string;
  required?: string[];
  properties?: Record<string, SchemaNode>;
  items?: SchemaNode;
};

function asSchemaNode(value: unknown): SchemaNode | null {
  if (!value || typeof value !== "object") return null;
  const node = value as SchemaNode;
  if (!node.type && !node.properties && !node.items) return null;
  return node;
}

/**
 * Walks the schema and the value together and reports every missing required
 * key, including keys nested inside objects and array items. The provider
 * does not enforce the schema strictly, so this catches drift like a
 * "beats" array arriving under a different name.
 */
function collectMissingPaths(value: unknown, schema: unknown, path = ""): string[] {
  const node = asSchemaNode(schema);
  if (!node) return [];

  const missing: string[] = [];

  if (node.type === "object" || node.properties) {
    if (!value || typeof value !== "object" || Array.isArray(value)) {
      return [`${path || "root"} (expected an object)`];
    }
    const record = value as Record<string, unknown>;
    for (const key of node.required ?? []) {
      if (!(key in record) || record[key] === null || record[key] === undefined) {
        missing.push(path ? `${path}.${key}` : key);
        continue;
      }
      const childSchema = node.properties?.[key];
      if (childSchema) {
        missing.push(...collectMissingPaths(record[key], childSchema, path ? `${path}.${key}` : key));
      }
    }
    return missing;
  }

  if (node.type === "array") {
    if (!Array.isArray(value)) {
      return [`${path || "root"} (expected an array)`];
    }
    if (!node.items) return missing;
    value.forEach((item, index) => {
      missing.push(...collectMissingPaths(item, node.items, `${path}[${index}]`));
    });
    return missing;
  }

  return missing;
}

/**
 * Generates a JSON object matching the given schema. The output is checked
 * against every required key in the schema, nested ones included; if the model
 * drifts, it is asked again with an explicit correction prompt.
 */
export async function generateJson<T>(options: AiOptions): Promise<T> {
  const schema = options.schema;

  const enforce = `${options.system} Your entire reply must be one valid JSON object that matches this schema, with no prose, no markdown and no code fences. Fill every required key with real, specific content and use exactly the key names given in the schema.`;

  let raw = await generateText({ ...options, system: enforce });

  for (let attempt = 0; attempt < 3; attempt++) {
    const parsed = extractJson(raw);
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      const missing = collectMissingPaths(parsed, schema);
      if (missing.length === 0) return parsed as T;
      if (attempt === 2) break;

      raw = await generateText({
        system:
          "You output valid JSON only. No prose, no markdown, no code fences. Keep the exact key names from the schema.",
        prompt: `Your previous reply did not match the schema. These paths were missing or the wrong shape: ${missing.slice(0, 20).join(", ")}.\n\nReturn the full JSON object again with every required key present and valid values, using exactly those key names.\n\nPrevious reply:\n${raw.slice(0, 9000)}`,
        temperature: 0,
        maxTokens: options.maxTokens ?? 4096,
        onWait: options.onWait,
      });
      continue;
    }

    if (attempt === 2) break;
    raw = await generateText({
      system:
        "You convert text into valid JSON. Reply with the JSON object only, no prose, no code fences. Never truncate the object.",
      prompt: `The following text was meant to be a single JSON object. Return it as valid JSON with the same keys and values. Keep every field complete and shorten long strings if needed.\n\n${raw.slice(0, 9000)}`,
      temperature: 0,
      maxTokens: options.maxTokens ?? 4096,
      onWait: options.onWait,
    });
  }

  console.error(
    "wealthos ai json generation failed",
    JSON.stringify({ length: raw.length, tail: raw.slice(-200) }),
  );
  throw new Error(
    "The AI did not return a complete result. Try again, or use a shorter brief so the answer fits in one response.",
  );
}
