import "server-only";

export type JsonSchema = Record<string, unknown>;

export type AiOptions = {
  system: string;
  prompt: string;
  schema?: JsonSchema;
  temperature?: number;
  maxTokens?: number;
};

const POLLINATIONS_URL = "https://text.pollinations.ai/openai";
const DEFAULT_MODEL = "openai-fast";

function extractJson(text: string): unknown {
  const trimmed = text.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/);
  const candidate = fenced ? fenced[1] : trimmed;
  try {
    return JSON.parse(candidate);
  } catch {
    const start = candidate.search(/[[{]/);
    if (start === -1) throw new Error("The model did not return JSON.");
    const end = Math.max(candidate.lastIndexOf("}"), candidate.lastIndexOf("]"));
    if (end <= start) throw new Error("The model returned malformed JSON.");
    return JSON.parse(candidate.slice(start, end + 1));
  }
}

async function callOpenAi(body: Record<string, unknown>): Promise<string> {
  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
    },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    console.error("openai error", res.status, await res.text());
    throw new Error("The AI provider rejected the request. Try again shortly.");
  }
  const data = (await res.json()) as {
    choices?: { message?: { content?: string } }[];
  };
  const content = data.choices?.[0]?.message?.content;
  if (!content) throw new Error("The AI provider returned an empty response.");
  return content;
}

async function callPollinations(body: Record<string, unknown>): Promise<string> {
  const res = await fetch(POLLINATIONS_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(120_000),
  });
  if (!res.ok) {
    console.error("pollinations error", res.status, await res.text());
    throw new Error("The AI provider is unavailable right now. Try again shortly.");
  }
  const data = (await res.json()) as {
    choices?: { message?: { content?: string } }[];
  };
  const content = data.choices?.[0]?.message?.content;
  if (!content) throw new Error("The AI provider returned an empty response.");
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
    max_tokens: options.maxTokens ?? 2000,
  };
  if (options.schema) {
    body.response_format = {
      type: "json_schema",
      json_schema: { name: "response", schema: options.schema, strict: false },
    };
  }

  if (process.env.OPENAI_API_KEY) {
    return callOpenAi(body);
  }
  return callPollinations({
    ...body,
    model: process.env.POLLINATIONS_MODEL ?? DEFAULT_MODEL,
  });
}

/** Generates and parses a JSON object matching the given schema. */
export async function generateJson<T>(options: AiOptions): Promise<T> {
  const raw = await generateText(options);
  try {
    return extractJson(raw) as T;
  } catch {
    throw new Error("The AI returned an unreadable response. Please try again.");
  }
}
