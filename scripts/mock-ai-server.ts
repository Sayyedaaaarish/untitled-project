/**
 * A local, OpenAI-compatible stand-in for the AI provider.
 *
 * It exists so the six AI tools can be exercised end to end — request, stream,
 * schema check, render, save — without depending on a third-party service that
 * may be rate limited or down. It answers with a JSON object that matches the
 * schema the app asked for, built from the app's own prompt definitions.
 *
 * It is a test double, not part of the product. The app only talks to it when
 * AI_PROVIDER_URL points at it.
 *
 * Run with: bun scripts/mock-ai-server.ts [port]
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

/** Every schema the app can ask for, matched by the system prompt it uses. */
function schemasFor(system: string): JsonSchema[] {
  const candidates: [string, JsonSchema | undefined][] = [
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

let requests = 0;

function answer(body: { messages?: { role: string; content: string }[] }) {
  requests += 1;

  const system =
    body.messages?.find((message) => message.role === "system")?.content ?? "";
  const user =
    body.messages?.find((message) => message.role === "user")?.content ?? "";

  // The app asks for JSON in the prompt when it wants a structured answer.
  const wantsJson = /json/i.test(system) || /json/i.test(user);
  const schema = mergeSchemas(schemasFor(system));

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

const server = createServer((request, response) => {
  if (!request.url?.includes("/chat/completions")) {
    response.writeHead(404, { "content-type": "text/plain" });
    response.end("not found");
    return;
  }

  const chunks: Buffer[] = [];
  request.on("data", (chunk: Buffer) => chunks.push(chunk));
  request.on("end", () => {
    let body: { messages?: { role: string; content: string }[] } = {};
    try {
      body = JSON.parse(Buffer.concat(chunks).toString("utf8"));
    } catch {
      /* an empty body is answered like any other request */
    }
    response.writeHead(200, { "content-type": "application/json" });
    response.end(JSON.stringify(answer(body)));
  });
});

server.listen(port, "127.0.0.1", () => {
  console.log(`mock AI provider listening on http://127.0.0.1:${port}`);
});
