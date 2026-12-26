/**
 * Measures how long each AI tool takes against the real provider.
 *
 * It is a measurement tool, not a test: it prints the time for each step and
 * the total, so a change to the pipeline can be compared against a baseline.
 *
 * Run with: bun --conditions react-server scripts/ai-timing.ts
 */
export {};

const { runIdeas, runAssistant } = await import("../src/lib/ai-tasks");

type Writer = {
  stage: (id: string, label: string, status: "running" | "done") => void;
  result: (data: unknown) => void;
  error: (message: string, code?: string) => void;
};

function makeWriter() {
  const marks: { label: string; status: string; at: number }[] = [];
  const started = Date.now();
  const writer: Writer = {
    stage: (id, label, status) => {
      if (status === "done") marks.push({ label, status, at: Date.now() - started });
    },
    result: () => undefined,
    error: () => undefined,
  };
  return { marks, writer };
}

async function measure(
  name: string,
  run: (writer: Writer) => Promise<unknown>,
): Promise<void> {
  const { writer, marks } = makeWriter();
  const started = Date.now();
  try {
    await run(writer);
    const total = Date.now() - started;
    console.log(`\n${name}: ${total}ms total`);
    for (const mark of marks) {
      console.log(`  - ${mark.label}: ${mark.at}ms`);
    }
  } catch (error) {
    console.log(
      `\n${name}: failed after ${Date.now() - started}ms — ${(error as Error).message}`,
    );
  }
}

await measure("Idea Generator", (writer) =>
  runIdeas(
    { writer },
    {
      skills: "Writing and teaching",
      interests: "gardening",
      budget: "INR 5,000",
      time: "10 hours a week",
      market: "India",
      count: 1,
    },
  ),
);

await measure("Business Assistant", (writer) =>
  runAssistant(
    { writer },
    { message: "How should I price a first balcony gardening workshop?", history: [] },
  ),
);
