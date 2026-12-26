/**
 * Phase 1 reliability checks for the AI pipeline.
 *
 * Two halves:
 *
 * 1. Pure checks on the parts that decide whether an answer is usable: the
 *    schema validator, the JSON extractor, the truncation detector and the
 *    browser-side task rules.
 * 2. End to end checks of the pipeline against a local provider double, one
 *    per failure mode: empty, malformed, truncated, wrong keys, wrong types,
 *    rate limited, provider down, timed out, and a flaky provider that fails
 *    once and then works.
 *
 * Nothing here calls a paid service. The provider double answers locally, so
 * the whole file runs offline and costs nothing.
 *
 * Run with: bun scripts/ai-reliability-check.ts
 */
import { startMockAiServer, setMockMode } from "./mock-ai-server";

// The pipeline modules are marked server-only so they cannot be pulled into
// a browser bundle. The `react-server` condition is what that marker means
// on the server, so it is set before anything is imported.
process.env.NODE_OPTIONS = `${process.env.NODE_OPTIONS ?? ""} --conditions=react-server`;

const {
  validateAgainstSchema,
  extractJson,
  splitSchema,
  looksTruncated,
} = await import("../src/lib/ai-schema");

const {
  startRun,
  failRun,
  finishRun,
  applyStageEvent,
  canStartRun,
  initialAiTaskState,
} = await import("../src/lib/ai-task-state");

const { generateJson, generateText } = await import("../src/lib/ai");
const { AiProviderError } = await import("../src/lib/ai-errors");

// The real prompts and schemas are used, so the local provider double builds
// an answer that matches exactly what the product asks for.
const { ideasPrompt } = await import("../src/lib/ai-prompts");

let passed = 0;
let failed = 0;
const failures: string[] = [];

function check(name: string, ok: boolean, detail = "") {
  if (ok) {
    passed += 1;
    console.log(`PASS  ${name}`);
  } else {
    failed += 1;
    failures.push(`${name}${detail ? ` — ${detail}` : ""}`);
    console.log(`FAIL  ${name}${detail ? ` — ${detail}` : ""}`);
  }
}

function section(title: string) {
  console.log(`\n— ${title} —`);
}

// --------------------------------------------------------------- the schema
const ideaSchema = {
  type: "object",
  properties: {
    name: { type: "string" },
    difficulty: { type: "string", enum: ["low", "medium", "high"] },
    monetization: { type: "array", items: { type: "string" } },
    startupCost: {
      type: "object",
      properties: {
        total: { type: "string" },
        items: { type: "array", items: { type: "string" } },
      },
      required: ["total", "items"],
    },
  },
  required: ["name", "difficulty", "monetization", "startupCost"],
};

const validIdea = {
  name: "Balcony Herb Box",
  difficulty: "low",
  monetization: ["Course fee"],
  startupCost: { total: "INR 5,000", items: ["Seeds, INR 500"] },
};

section("schema validation");

check(
  "a correct object passes",
  validateAgainstSchema(validIdea, ideaSchema).every((i) => i.severity !== "error"),
);
check(
  "a missing required key is an error",
  validateAgainstSchema({ ...validIdea, name: undefined }, ideaSchema).some(
    (i) => i.severity === "error" && i.path === "name",
  ),
);
check(
  "a wrong scalar type is an error",
  validateAgainstSchema({ ...validIdea, name: 42 }, ideaSchema).some(
    (i) => i.severity === "error" && i.path === "name",
  ),
);
check(
  "a wrong array type is an error",
  validateAgainstSchema({ ...validIdea, monetization: "one" }, ideaSchema).some(
    (i) => i.severity === "error" && i.path === "monetization",
  ),
);
check(
  "a wrong array item type is an error",
  validateAgainstSchema(
    { ...validIdea, monetization: [1, 2] },
    ideaSchema,
  ).some((i) => i.severity === "error" && i.path.includes("monetization")),
);
check(
  "a wrong nested object type is an error",
  validateAgainstSchema({ ...validIdea, startupCost: "cheap" }, ideaSchema).some(
    (i) => i.severity === "error" && i.path === "startupCost",
  ),
);
check(
  "a wrong nested key type is an error",
  validateAgainstSchema(
    { ...validIdea, startupCost: { total: 5, items: ["x"] } },
    ideaSchema,
  ).some((i) => i.severity === "error" && i.path === "startupCost.total"),
);
check(
  "a value outside the enum is an error",
  validateAgainstSchema({ ...validIdea, difficulty: "impossible" }, ideaSchema).some(
    (i) => i.severity === "error" && i.path === "difficulty",
  ),
);
check(
  "an empty string is a warning, not an error",
  validateAgainstSchema({ ...validIdea, name: "" }, ideaSchema).every(
    (i) => i.severity !== "error",
  ),
);

section("answer extraction");

check(
  "plain JSON is read",
  JSON.stringify(extractJson('{"a":1}')) === JSON.stringify({ value: { a: 1 }, truncated: false }),
);
check(
  "JSON in a code fence is read",
  (extractJson('```json\n{"a":1}\n```').value as { a: number }).a === 1,
);
check(
  "JSON wrapped in prose is read",
  (extractJson('Sure! Here you go: {"a":1} Hope that helps').value as { a: number }).a === 1,
);
check("prose with no JSON gives nothing", extractJson("Just some prose.").value === null);
check(
  "a cut off object is reported as truncated",
  extractJson('{"a":1,"b":{"c":2').truncated === true,
);
check(
  "a cut off string is reported as truncated",
  looksTruncated('{"a":"unfinished') === true,
);
check("a complete object is not truncated", looksTruncated('{"a":1}') === false);

section("schema splitting");

const parts = splitSchema(ideaSchema, 2);
check("a schema with four keys splits into two", parts.length === 2, `got ${parts.length}`);
check(
  "every required key appears in exactly one part",
  parts.flatMap((p) => p.keys).sort().join(",") ===
    (ideaSchema.required as string[]).sort().join(","),
);

section("browser task rules");

const withResult = finishRun(startRun(initialAiTaskState), { ideas: ["first"] });
check("a run that has not started may start", canStartRun(initialAiTaskState));
check("a run in progress may not start again", !canStartRun(startRun(initialAiTaskState)));

const failedRun = failRun(withResult, "The provider timed out.", "AI_TIMEOUT");
check(
  "a failed run keeps the previous result",
  (failedRun.result as { ideas: string[] }).ideas[0] === "first",
);
check("a failed run records the error", failedRun.error === "The provider timed out.");
check("a failed run is in the error state", failedRun.status === "error");

const cancelled = failRun(withResult, "Generation cancelled.", "AI_CANCELLED");
check("a cancelled run returns to idle", cancelled.status === "idle");
check("a cancelled run keeps the previous result", cancelled.result === withResult.result);

const staged = applyStageEvent(initialAiTaskState, {
  id: "one",
  label: "Reading your brief",
  status: "running",
});
check("a stage event adds a row", staged.stages.length === 1);
check(
  "a finished stage is marked done",
  applyStageEvent(staged, { id: "one", label: "Reading your brief", status: "done" })
    .stages[0].status === "done",
);
check(
  "starting a run clears the stage list but keeps the result",
  startRun(withResult).result === withResult.result &&
    startRun(withResult).stages.length === 0,
);

// ------------------------------------------------------------- the pipeline
section("the pipeline against a local provider double");

// A free port is chosen by the operating system, so two runs never clash.
const server = await startMockAiServer({ port: 0 });
const address = server.address();
const port = typeof address === "object" && address ? address.port : 0;
process.env.AI_PROVIDER_URL = `http://127.0.0.1:${port}/chat/completions`;
process.env.AI_MIN_INTERVAL_MS = "0";
process.env.AI_TIMEOUT_MS = "4000";
delete process.env.OPENAI_API_KEY;

await new Promise((resolve) => setTimeout(resolve, 300));

const call = {
  system: ideasPrompt.core.system,
  prompt: ideasPrompt.core.build({
    skills: "Writing and teaching",
    interests: "gardening",
    budget: "INR 5,000",
    time: "10 hours a week",
    market: "India",
  }),
  schema: ideasPrompt.core.schema,
  feature: "ideas",
  maxTokens: 1500,
};

async function expectError(
  name: string,
  mode: string,
  code: string,
): Promise<number> {
  setMockMode(mode as never);
  const started = Date.now();
  try {
    await generateJson(call);
    check(name, false, "no error was raised");
    return 0;
  } catch (error) {
    const actual = error instanceof AiProviderError ? error.code : "not-an-ai-error";
    check(name, actual === code, `expected ${code}, got ${actual}`);
    return Date.now() - started;
  }
}

setMockMode("ok");
const startedOk = Date.now();
const good = await generateJson<Record<string, unknown>>(call).catch(() => null);
const okMs = Date.now() - startedOk;
check(
  "a good answer comes back and matches the schema",
  good !== null &&
    validateAgainstSchema(good, ideasPrompt.core.schema).every(
      (i) => i.severity !== "error",
    ),
);
console.log(`      a good answer took ${okMs}ms`);

const text = await generateText({
  system: "You are a business strategist.",
  prompt: "Give one tip.",
  feature: "assistant",
}).catch(() => null);
check("a plain text answer comes back", typeof text === "string" && text.length > 0);

await expectError("an empty answer is refused", "empty", "AI_EMPTY_RESPONSE");
await expectError("malformed JSON is refused", "malformed", "AI_SCHEMA_INVALID");
await expectError("an answer with the wrong keys is refused", "wrong-schema", "AI_SCHEMA_INVALID");
await expectError("an answer with the wrong types is refused", "wrong-types", "AI_SCHEMA_INVALID");
await expectError("a truncated answer is refused or recovered", "truncated", "AI_SCHEMA_INVALID");

const rateMs = await expectError("a rate limit is reported", "rate-limit", "AI_RATE_LIMITED");
console.log(`      the rate limit case took ${rateMs}ms`);

await expectError("a provider outage is reported", "server-error", "AI_PROVIDER_DOWN");

// The timeout case waits for the provider's own timeout, three times over.
process.env.AI_TIMEOUT_MS = "900";
await expectError("a timeout is reported", "timeout", "AI_TIMEOUT");
process.env.AI_TIMEOUT_MS = "4000";

// A provider that fails once and then works should be recovered by the retry.
setMockMode("flaky");
const flaky = await generateJson<Record<string, unknown>>(call).catch(() => null);
check(
  "a provider that fails once is retried and succeeds",
  flaky !== null &&
    validateAgainstSchema(flaky, ideasPrompt.core.schema).every(
      (i) => i.severity !== "error",
    ),
);

// An answer that was cut off is recovered by asking for the object in
// parts and joining the answers.
setMockMode("truncated-once");
const recovered = await generateJson<Record<string, unknown>>(call).catch(() => null);
check(
  "a cut off answer is recovered by asking for it in parts",
  recovered !== null &&
    validateAgainstSchema(recovered, ideasPrompt.core.schema).every(
      (i) => i.severity !== "error",
    ),
);

// The same must be true when the failure is a shape the answer does not
// match: the pipeline asks the model to repair it.
setMockMode("wrong-schema");
const repaired = await generateJson<Record<string, unknown>>(call).catch(() => null);
check(
  "an answer with the wrong keys is not returned as if it were right",
  repaired === null,
);

section("a good result is never replaced by a broken one");

let stored: { name: string } | null = { name: validIdea.name };
setMockMode("server-error");
try {
  const replacement = await generateJson<{ name: string }>(call);
  stored = replacement;
} catch {
  /* the failed run must not touch the stored value */
}
check("the stored result survives a failed run", stored !== null && stored.name === validIdea.name);

server.close();

// ------------------------------------------------------------------- report
console.log(`\n${passed} passed, ${failed} failed`);
if (failures.length) {
  console.log("\nfailures:");
  for (const failure of failures) console.log(`- ${failure}`);
}
process.exit(failed === 0 ? 0 : 1);
