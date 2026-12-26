/**
 * A local, OpenAI-compatible stand-in for the AI provider.
 *
 * It exists so the AI tools can be exercised end to end — request, stream,
 * schema check, render, save — without depending on a third-party service
 * that may be rate limited or down. It answers with a JSON object that matches
 * the schema the app asked for, built from the app's own prompt definitions.
 *
 * It can also be told to fail in a specific way, so every failure path in the
 * pipeline can be tested for real without spending anything.
 *
 * It is a test double, not part of the product. The app only talks to it when
 * AI_PROVIDER_URL points at it.
 *
 * Run with: bun scripts/mock-ai-server.ts [port]
 *
 * Failure modes are chosen with the MOCK_AI_MODE environment variable, or per
 * request with the `x-mock-mode` header:
 *
 *   ok           a normal, valid answer (the default)
 *   empty        an answer with no content
 *   malformed    content that is not JSON at all
 *   truncated    a JSON object that was cut off part way through
 *   wrong-schema a valid JSON object with the wrong keys
 *   wrong-types  the right keys with the wrong value types
 *   timeout      no answer at all
 *   rate-limit   HTTP 429 with a retry hint
 *   server-error HTTP 503
 *   slow         a valid answer, but late
 *   flaky        the first attempt fails, later attempts succeed
 *   truncated-once  the first answer is cut off, later answers are whole
 */
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";

// The prompt module is marked server-only because it ships with the server
// bundle. The stand-in runs on the server too, so the marker is stripped from
// a temporary copy that is imported instead.
const source = await readFile(
  new URL("../src/lib/ai-prompts.ts", import.meta.url),
  "utf8",
);
const tempDir = join(tmpdir(), "wealthos-mock");
await mkdir(tempDir, { recursive: true });
const tempFile = join(tempDir, "ai-prompts.ts");
await writeFile(
  tempFile,
  source.replace(/^\s*import "server-only";\s*$/m, ""),
  "utf8",
);

const {
  ideasPrompt,
  businessPlanPrompt,
  digitalProductPrompt,
  landingPagePrompt,
  marketingPrompt,
} = (await import(tempFile)) as typeof import("../src/lib/ai-prompts");

type JsonSchema = Record<string, unknown>;

const port = Number(process.argv[2] ?? 4020);

export type MockMode =
  | "ok"
  | "empty"
  | "malformed"
  | "truncated"
  | "wrong-schema"
  | "wrong-types"
  | "timeout"
  | "rate-limit"
  | "server-error"
  | "slow"
  | "flaky"
  | "truncated-once";

/** Every schema the app can ask for, matched by the system prompt it uses. */
function schemasFor(system: string): JsonSchema[] {
  const candidates: [string, JsonSchema | undefined][] = [
    // The combined prompts come first: they are what the tools use now, and
    // they must be matched before the older per-step prompts.
    [ideasPrompt.combined.system, ideasPrompt.combined.schema],
    [businessPlanPrompt.combined.system, businessPlanPrompt.combined.schema],
    [digitalProductPrompt.combined.system, digitalProductPrompt.combined.schema],
    [landingPagePrompt.combined.system, landingPagePrompt.combined.schema],
    [marketingPrompt.combined.system, marketingPrompt.combined.schema],
    [ideasPrompt.core.system, ideasPrompt.core.schema],
    [ideasPrompt.playbook.system, ideasPrompt.playbook.schema],
    [businessPlanPrompt.core.system, businessPlanPrompt.core.schema],
    [businessPlanPrompt.dayByDay.system, businessPlanPrompt.dayByDay.schema],
    [digitalProductPrompt.concept.system, digitalProductPrompt.concept.schema],
    [digitalProductPrompt.content.system, digitalProductPrompt.content.schema],
    [landingPagePrompt.core.system, landingPagePrompt.core.schema],
    [landingPagePrompt.finish.system, landingPagePrompt.finish.schema],
    [marketingPrompt.strategy.system, marketingPrompt.strategy.schema],
    [marketingPrompt.creative.system, marketingPrompt.creative.schema],
  ];
  // The app appends its own JSON instruction to the system prompt, so the
  // match is on the start of the prompt rather than the whole string. Two
  // steps of one tool share a system prompt, so every match is used.
  return candidates
    .filter(([text]) => system.startsWith(text))
    .map(([, schema]) => schema)
    .filter((schema): schema is JsonSchema => Boolean(schema));
}

/** Merges schemas so one answer can satisfy every step of a tool. */
function mergeSchemas(schemas: JsonSchema[]): JsonSchema {
  if (schemas.length === 1) return schemas[0];
  const properties: Record<string, JsonSchema> = {};
  const required = new Set<string>();
  for (const schema of schemas) {
    Object.assign(
      properties,
      (schema.properties ?? {}) as Record<string, JsonSchema>,
    );
    for (const key of (schema.required ?? []) as string[]) required.add(key);
  }
  return { type: "object", properties, required: [...required] };
}

type MockBody = {
  messages?: { role: string; content: string }[];
  response_format?: {
    type?: string;
    json_schema?: { name?: string; schema?: JsonSchema };
  };
};

/**
 * The schema the app asked for, taken straight from the request.
 *
 * The app sends the schema with every structured request, so this is the
 * most faithful answer to build. The system prompt is only used as a
 * fallback, for calls that do not carry a schema.
 */
function schemaFor(body: MockBody): JsonSchema {
  const requested = body.response_format?.json_schema?.schema;
  if (requested && typeof requested === "object") return requested;
  const system =
    body.messages?.find((message) => message.role === "system")?.content ?? "";
  return mergeSchemas(schemasFor(system));
}

/** Writes a readable value for one property, so nothing looks like a placeholder. */
function sample(key: string, schema: JsonSchema): unknown {
  const enumValues = schema.enum;
  if (Array.isArray(enumValues) && enumValues.length) return enumValues[0];

  const type = schema.type;
  if (type === "number" || type === "integer") return 42;
  if (type === "boolean") return true;
  if (type === "array") {
    const items = (schema.items ?? {}) as JsonSchema;
    return [sample(key, items)];
  }
  if (type === "object" || schema.properties) {
    const properties = (schema.properties ?? {}) as Record<string, JsonSchema>;
    const out: Record<string, unknown> = {};
    for (const [name, child] of Object.entries(properties)) {
      out[name] = sample(name, child);
    }
    return out;
  }

  const label = key.replace(/([A-Z])/g, " $1").trim().toLowerCase();
  const text: Record<string, string> = {
    name: "Balcony Herb Box",
    tagline: "Fresh herbs from a 3-foot balcony",
    description: "A guided balcony-growing course for apartment dwellers.",
    cta: "Join the course",
    difficulty: "low",
    pageTitle: "Balcony Herb Box — Grow in 30 Days",
    metaDescription: "A practical balcony-growing course for city apartments.",
    footer: "© Balcony Herb Box",
    colorMood: "cool ice blue and warm sand",
  };
  return text[key] ?? `Sample ${label}`;
}

/** Builds a complete object for a schema, including every required key. */
function build(schema: JsonSchema): Record<string, unknown> {
  const properties = (schema.properties ?? {}) as Record<string, JsonSchema>;
  const out: Record<string, unknown> = {};
  for (const [name, child] of Object.entries(properties)) {
    out[name] = sample(name, child);
  }
  return out;
}

/** The same object, but every value is the wrong type. */
function buildWrongTypes(schema: JsonSchema): Record<string, unknown> {
  const properties = (schema.properties ?? {}) as Record<string, JsonSchema>;
  const out: Record<string, unknown> = {};
  for (const [name, child] of Object.entries(properties)) {
    out[name] = wrongTypeFor(child);
  }
  return out;
}

function wrongTypeFor(schema: JsonSchema): unknown {
  const type = schema.type;
  if (type === "array") return "not a list";
  if (type === "object" || schema.properties) return "not an object";
  if (type === "number" || type === "integer") return "not a number";
  if (type === "boolean") return "not a boolean";
  return 12345;
}

let requests = 0;
/** How many requests have been answered in the current flaky run. */
let flakyCount = 0;

function answer(body: MockBody) {
  requests += 1;

  const system =
    body.messages?.find((message) => message.role === "system")?.content ?? "";
  const user =
    body.messages?.find((message) => message.role === "user")?.content ?? "";

  // The app asks for JSON in the prompt when it wants a structured answer.
  const wantsJson = /json/i.test(system) || /json/i.test(user);
  const schema = schemaFor(body);

  let content: string;
  if (wantsJson && Object.keys((schema.properties ?? {}) as object).length) {
    content = JSON.stringify(build(schema));
  } else {
    content = [
      "Here is a clear, practical answer built around three steps.",
      "Start by choosing one customer group and one problem you can solve well.",
      "Then test the offer with a small paid offer before you build anything large.",
      "Keep the launch small, measure what happens, and improve from real numbers.",
    ].join("\n");
  }

  return {
    id: `mock-${requests}`,
    object: "chat.completion",
    model: "wealthos-mock",
    choices: [
      {
        index: 0,
        message: { role: "assistant", content },
        finish_reason: "stop",
      },
    ],
    usage: { prompt_tokens: 100, completion_tokens: 200, total_tokens: 300 },
  };
}

/**
 * The body for one mode.
 *
 * `mode` decides how the answer is broken, and `schema` is the schema the
 * app asked for, so the broken answer can be built against it.
 */
function bodyFor(mode: MockMode, schema: JsonSchema) {
  const wantsJson = Object.keys((schema.properties ?? {}) as object).length > 0;

  switch (mode) {
    case "empty":
      return { status: 200, json: answer({ messages: [] }), content: "" };
    case "malformed":
      return { status: 200, json: answer({ messages: [] }), content: "Sure! Here is your plan: {not json at all" };
    case "truncated": {
      const full = wantsJson ? JSON.stringify(build(schema)) : "{\"a\":1";
      return {
        status: 200,
        json: answer({ messages: [] }),
        content: full.slice(0, Math.max(20, Math.floor(full.length / 2))),
      };
    }
    case "wrong-schema":
      return {
        status: 200,
        json: answer({ messages: [] }),
        content: JSON.stringify({
          retailPrice: 499,
          grossProfitPerUnit: 210,
          profitMarginPercentage: 42,
          breakEvenUnits: 38,
        }),
      };
    case "wrong-types":
      return {
        status: 200,
        json: answer({ messages: [] }),
        content: JSON.stringify(buildWrongTypes(schema)),
      };
    default:
      return { status: 200, json: answer({ messages: [] }), content: undefined };
  }
}

/**
 * The mode the stand-in is currently in.
 *
 * It can be changed at runtime through the control endpoint, so one test
 * script can walk through every failure case against a single running app.
 */
let activeMode: MockMode | undefined = process.env.MOCK_AI_MODE as MockMode | undefined;

/** Sets the mode for the next requests. */
export function setMockMode(mode: MockMode | undefined): void {
  activeMode = mode;
  flakyCount = 0;
}

/** The mode the stand-in is currently in. */
export function getMockMode(): MockMode | undefined {
  return activeMode;
}

/**
 * Starts the stand-in provider.
 *
 * It is exported so the failure tests can run it in-process and change the
 * mode between cases without paying for a real provider call.
 */
export async function startMockAiServer(options: { port?: number } = {}) {
  const listenPort = options.port ?? port;

  const server = createServer((request, response) => {
    // A control endpoint lets a test script choose the next failure mode
    // without restarting anything.
    if (request.url?.startsWith("/__mock/mode")) {
      response.writeHead(200, { "content-type": "application/json" });
      response.end(JSON.stringify({ mode: activeMode ?? "ok" }));
      return;
    }
    if (request.method === "POST" && request.url?.startsWith("/__mock/mode")) {
      const chunks: Buffer[] = [];
      request.on("data", (chunk: Buffer) => chunks.push(chunk));
      request.on("end", () => {
        let next: MockMode | undefined;
        try {
          const parsed = JSON.parse(Buffer.concat(chunks).toString("utf8")) as {
            mode?: MockMode;
          };
          next = parsed.mode;
        } catch {
          next = undefined;
        }
        setMockMode(next);
        response.writeHead(200, { "content-type": "application/json" });
        response.end(JSON.stringify({ mode: activeMode ?? "ok" }));
      });
      return;
    }

    // Any path is treated as the chat completion endpoint, so the stand-in
    // can be pointed at with either /openai or /chat/completions.
    if (request.method !== "POST") {
      response.writeHead(404, { "content-type": "text/plain" });
      response.end("not found");
      return;
    }

    const chunks: Buffer[] = [];
    request.on("data", (chunk: Buffer) => chunks.push(chunk));
    request.on("end", () => {
      let body: MockBody = {};
      try {
        body = JSON.parse(Buffer.concat(chunks).toString("utf8"));
      } catch {
        /* an empty body is answered like any other request */
      }

      const header = request.headers["x-mock-mode"];
      const mode = (typeof header === "string" ? header : activeMode) as
        | MockMode
        | undefined;

      if (mode === "timeout") {
        // Never answer. The client's own timeout has to end this.
        return;
      }

      if (mode === "rate-limit") {
        response.writeHead(429, {
          "content-type": "application/json",
          "retry-after": "1",
        });
        response.end(
          JSON.stringify({
            error: {
              message: "Rate limit reached. Please retry after 1s.",
              code: "FREE_LIMIT",
            },
          }),
        );
        return;
      }

      if (mode === "server-error") {
        response.writeHead(503, { "content-type": "application/json" });
        response.end(JSON.stringify({ error: { message: "Service unavailable." } }));
        return;
      }

      if (mode === "flaky") {
        flakyCount += 1;
        if (flakyCount <= 1) {
          response.writeHead(503, { "content-type": "application/json" });
          response.end(JSON.stringify({ error: { message: "Temporary failure." } }));
          return;
        }
      }

      if (mode === "truncated-once") {
        flakyCount += 1;
        if (flakyCount <= 1) {
          const schema = schemaFor(body);
          const full = JSON.stringify(build(schema));
          const cut = full.slice(0, Math.max(20, Math.floor(full.length / 2)));
          response.writeHead(200, { "content-type": "application/json" });
          response.end(
            JSON.stringify({
              ...answer(body),
              choices: [
                { index: 0, message: { role: "assistant", content: cut }, finish_reason: "length" },
              ],
            }),
          );
          return;
        }
      }

      if (mode === "slow") {
        setTimeout(() => {
          response.writeHead(200, { "content-type": "application/json" });
          response.end(JSON.stringify(answer(body)));
        }, 3000);
        return;
      }

      const schema = schemaFor(body);

      // A provider that fails once and then works must answer normally
      // after the first attempt, so it is treated as a good answer.
      const effectiveMode = mode === "flaky" || mode === "truncated-once" ? "ok" : mode;

      if (effectiveMode && effectiveMode !== "ok") {
        const built = bodyFor(effectiveMode, schema);
        const payload = {
          ...built.json,
          choices: [
            {
              index: 0,
              message: { role: "assistant", content: built.content ?? "" },
              finish_reason: "stop",
            },
          ],
        };
        response.writeHead(built.status, { "content-type": "application/json" });
        response.end(JSON.stringify(payload));
        return;
      }

      response.writeHead(200, { "content-type": "application/json" });
      response.end(JSON.stringify(answer(body)));
    });
  });

  await new Promise<void>((resolve) => {
    server.listen(listenPort, "127.0.0.1", () => {
      const address = server.address();
      const bound = typeof address === "object" && address ? address.port : listenPort;
      console.log(`mock AI provider listening on http://127.0.0.1:${bound}`);
      resolve();
    });
  });
  return server;
}

// Only start listening when this file is run directly.
if ((import.meta as unknown as { main?: boolean }).main) {
  await startMockAiServer();
}
