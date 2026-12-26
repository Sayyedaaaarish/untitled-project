/**
 * End to end checks for the work behind each AI tool.
 *
 * The task functions hold the whole of a tool's logic, so they can be driven
 * directly: real prompts, the local provider double, the real schema
 * validation and the real stream events.
 *
 * Each tool is run twice: once when the provider answers well, and once when
 * the provider fails, to prove that a failure never produces a half result
 * and never reaches the user as if it were finished.
 *
 * Run with: bun --conditions react-server scripts/ai-routes-check.ts
 */
import { startMockAiServer, setMockMode } from "./mock-ai-server";

const server = await startMockAiServer({ port: 0 });
const address = server.address();
const port = typeof address === "object" && address ? address.port : 0;

process.env.AI_PROVIDER_URL = `http://127.0.0.1:${port}/chat/completions`;
process.env.AI_MIN_INTERVAL_MS = "0";
process.env.AI_TIMEOUT_MS = "8000";

const {
  runIdeas,
  runBusinessPlan,
  runDigitalProduct,
  runLandingPage,
  runMarketing,
  runAssistant,
} = await import("../src/lib/ai-tasks");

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

type Writer = {
  stage: (id: string, label: string, status: "running" | "done") => void;
  result: (data: unknown) => void;
  error: (message: string, code?: string) => void;
};

/** A writer that records what the tool reported. */
function makeWriter() {
  const stages: { id: string; label: string; status: string }[] = [];
  const writer: Writer = {
    stage: (id, label, status) => {
      const index = stages.findIndex((stage) => stage.id === id);
      if (index === -1) stages.push({ id, label, status });
      else stages[index] = { id, label, status };
    },
    result: () => undefined,
    error: () => undefined,
  };
  return { stages, writer };
}

type ToolCase = {
  name: string;
  key: string;
  run: (context: { writer: Writer; signal?: AbortSignal }) => Promise<Record<string, unknown>>;
  verify?: (data: Record<string, unknown>) => boolean;
};

const tools: ToolCase[] = [
  {
    name: "Idea Generator",
    key: "ideas",
    run: (context) =>
      runIdeas(context, {
        skills: "Writing and teaching",
        interests: "gardening",
        budget: "INR 5,000",
        time: "10 hours a week",
        market: "India",
        count: 1,
      }),
    verify: (data) => Array.isArray(data.ideas) && data.ideas.length === 1,
  },
  {
    name: "Business Builder",
    key: "plan",
    run: (context) =>
      runBusinessPlan(context, {
        idea: "A newsletter that teaches people to grow herbs on a balcony.",
      }),
    verify: (data) => Boolean(data.plan),
  },
  {
    name: "Digital Product Studio",
    key: "product",
    run: (context) =>
      runDigitalProduct(context, {
        topic: "Balcony gardening for beginners",
        productType: "ebook",
      }),
    verify: (data) => Boolean(data.product),
  },
  {
    name: "Website Builder",
    key: "page",
    run: (context) =>
      runLandingPage(context, {
        business: "A balcony gardening course for apartment dwellers in Indian cities.",
      }),
    verify: (data) => Boolean(data.page),
  },
  {
    name: "Marketing Studio",
    key: "kit",
    run: (context) =>
      runMarketing(context, {
        business: "A balcony gardening course for apartment dwellers.",
        focus: "Instagram",
      }),
    verify: (data) => Boolean(data.kit),
  },
  {
    name: "Business Assistant",
    key: "answer",
    run: (context) =>
      runAssistant(context, {
        message: "How should I price a first balcony gardening workshop?",
        history: [],
      }),
    verify: (data) => typeof data.answer === "string" && data.answer.length > 0,
  },
];

console.log("\n— each tool with a working provider —");

for (const tool of tools) {
  setMockMode("ok");
  const { writer, stages } = makeWriter();
  const started = Date.now();
  let data: Record<string, unknown> | null = null;
  let error: unknown = null;
  try {
    data = await tool.run({ writer });
  } catch (caught) {
    error = caught;
  }
  const seconds = ((Date.now() - started) / 1000).toFixed(1);

  check(
    `${tool.name} returns a result`,
    data !== null,
    error ? `error: ${(error as Error).message}` : `no result after ${seconds}s`,
  );
  check(
    `${tool.name} reports real progress`,
    stages.length >= 1 && stages.every((stage) => Boolean(stage.id)),
    `${stages.length} stages`,
  );
  if (data) {
    check(`${tool.name} returns its own result key`, Boolean(data[tool.key]));
    if (tool.verify) {
      check(`${tool.name} returns a complete result`, tool.verify(data));
    }
  }
  console.log(`      ${tool.name} answered in ${seconds}s`);
}

console.log("\n— each tool when the provider fails —");

for (const tool of tools) {
  setMockMode("server-error");
  const { writer } = makeWriter();
  let data: unknown = null;
  let error: unknown = null;
  try {
    data = await tool.run({ writer });
  } catch (caught) {
    error = caught;
  }

  check(
    `${tool.name} reports an error instead of a result`,
    error !== null && data === null,
    data !== null ? "a result was returned despite the failure" : "no error raised",
  );
  if (error) {
    const message = (error as Error).message;
    check(
      `${tool.name} tells the user their previous work is safe`,
      message.toLowerCase().includes("safe"),
      message,
    );
  }
}

console.log("\n— a broken answer never reaches the user —");

setMockMode("wrong-schema");
{
  const { writer } = makeWriter();
  let data: unknown = null;
  let error: unknown = null;
  try {
    data = await runIdeas(
      { writer },
      {
        skills: "Writing",
        interests: "gardening",
        budget: "INR 5,000",
        time: "10 hours a week",
        market: "India",
        count: 1,
      },
    );
  } catch (caught) {
    error = caught;
  }
  check("an answer with the wrong keys is not returned as a result", data === null);
  check(
    "the user is told the previous work is safe",
    error !== null && (error as Error).message.toLowerCase().includes("safe"),
  );
}

console.log("\n— a cancelled run stops —");

setMockMode("slow");
{
  const controller = new AbortController();
  const { writer } = makeWriter();
  const running = runIdeas(
    { writer, signal: controller.signal },
    {
      skills: "Writing",
      interests: "gardening",
      budget: "INR 5,000",
      time: "10 hours a week",
      market: "India",
      count: 1,
    },
  );
  setTimeout(() => controller.abort(), 200);
  let error: unknown = null;
  try {
    await running;
  } catch (caught) {
    error = caught;
  }
  check(
    "a cancelled run stops and says so",
    error !== null && (error as Error).message.toLowerCase().includes("cancel"),
    error ? (error as Error).message : "no error was raised",
  );
}

console.log("\n— several users at once —");

setMockMode("ok");
{
  const runs = Array.from({ length: 4 }, (_, index) => {
    const { writer } = makeWriter();
    return runIdeas(
      { writer },
      {
        skills: `Skill ${index}`,
        interests: "gardening",
        budget: "INR 5,000",
        time: "10 hours a week",
        market: "India",
        count: 1,
      },
    ).catch(() => null);
  });
  const results = await Promise.all(runs);
  check(
    "four simultaneous runs all finish",
    results.every((result) => result !== null),
    `${results.filter((result) => result === null).length} failed`,
  );
}

server.close();

console.log(`\n${passed} passed, ${failed} failed`);
if (failures.length) {
  console.log("\nfailures:");
  for (const failure of failures) console.log(`- ${failure}`);
}
process.exit(failed === 0 ? 0 : 1);
