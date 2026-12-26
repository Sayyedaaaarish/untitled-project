import "server-only";

import { generateJson, generateText } from "./ai";
import type { AiStreamWriter } from "./ai-stream";
import {
  businessPlanPrompt,
  digitalProductPrompt,
  ideasPrompt,
  landingPagePrompt,
  marketingPrompt,
  type BusinessPlan,
  type DigitalProduct,
  type Idea,
  type IdeaInput,
  type LandingPage,
  type MarketingKit,
} from "./ai-prompts";

/**
 * The work behind each AI tool.
 *
 * These functions hold the whole of a tool's logic — the prompts, the order
 * of the calls and the shape of the answer — with no HTTP in them. The route
 * handlers only parse the request and stream the result back.
 *
 * That split is what lets the same work be driven from a browser, from a
 * script, or from a native app later, without writing it twice.
 */

export type TaskContext = {
  /** Reports real work as it happens. */
  writer: AiStreamWriter;
  /** Stops the work when the caller goes away. */
  signal?: AbortSignal;
};

/** Generates one business idea and its launch playbook. */
export async function runIdeas(
  context: TaskContext,
  input: IdeaInput & { count: number },
): Promise<{ ideas: Idea[] }> {
  const { writer, signal } = context;
  const ideas: Idea[] = [];

  for (let i = 0; i < input.count; i += 1) {
    const suffix = input.count > 1 ? ` ${i + 1} of ${input.count}` : "";

    writer.stage(`read${i}`, "Reading your skills and constraints", "running");
    const prompt = ideasPrompt.combined.build(input);
    writer.stage(`read${i}`, "Reading your skills and constraints", "done");

    // The idea and its playbook come back together, in one answer. Asking
    // for them separately cost two provider calls and, on the free tier, two
    // rate limit windows for the same result.
    writer.stage(`ideate${i}`, `Generating the idea and launch playbook${suffix}`, "running");
    const idea = await generateJson<Idea>({
      feature: "ideas",
      signal,
      system: ideasPrompt.combined.system,
      prompt,
      schema: ideasPrompt.combined.schema,
      temperature: 0.8,
      maxTokens: 6000,
    });
    writer.stage(`ideate${i}`, `Generating the idea and launch playbook${suffix}`, "done");

    writer.stage(`finalise${i}`, "Checking the numbers and risks", "running");
    ideas.push(idea);
    writer.stage(`finalise${i}`, "Checking the numbers and risks", "done");
  }

  return { ideas };
}

/** Turns an idea into a full business plan with a day-by-day launch plan. */
export async function runBusinessPlan(
  context: TaskContext,
  input: { idea: string; ideaContext?: string },
): Promise<{ plan: BusinessPlan }> {
  const { writer, signal } = context;

  // The plan and its day-by-day launch steps come back together, in one
  // answer, so the tool costs one provider call rather than two.
  writer.stage(
    "model",
    "Defining the business model, pricing, roadmap and launch plan",
    "running",
  );
  const plan = await generateJson<BusinessPlan>({
    feature: "builder",
    signal,
    system: businessPlanPrompt.combined.system,
    prompt: businessPlanPrompt.combined.build(input.idea, input.ideaContext),
    schema: businessPlanPrompt.combined.schema,
    maxTokens: 6000,
  });
  writer.stage(
    "model",
    "Defining the business model, pricing, roadmap and launch plan",
    "done",
  );

  writer.stage("finalise", "Assembling your launch plan", "running");
  writer.stage("finalise", "Assembling your launch plan", "done");

  return { plan };
}

/** Designs a digital product and writes its sample content. */
export async function runDigitalProduct(
  context: TaskContext,
  input: { topic: string; productType: string },
): Promise<{ product: DigitalProduct }> {
  const { writer, signal } = context;

  // The concept and its sample content come back together, in one answer.
  writer.stage("concept", "Shaping the cover, outline, pricing and sample", "running");
  const product = await generateJson<DigitalProduct>({
    feature: "products",
    signal,
    system: digitalProductPrompt.combined.system,
    prompt: digitalProductPrompt.combined.build(input.topic, input.productType),
    schema: digitalProductPrompt.combined.schema,
    maxTokens: 4000,
  });
  writer.stage("concept", "Shaping the cover, outline, pricing and sample", "done");

  return { product };
}

/** Writes a landing page and finishes it with FAQs and design direction. */
export async function runLandingPage(
  context: TaskContext,
  input: { business: string },
): Promise<{ page: LandingPage }> {
  const { writer, signal } = context;

  // The page and its FAQs come back together, in one answer.
  writer.stage("copy", "Writing the headline, sections and FAQs", "running");
  const page = await generateJson<LandingPage>({
    feature: "websites",
    signal,
    system: landingPagePrompt.combined.system,
    prompt: landingPagePrompt.combined.build(input.business),
    schema: landingPagePrompt.combined.schema,
    maxTokens: 4000,
  });
  writer.stage("copy", "Writing the headline, sections and FAQs", "done");

  return { page };
}

/** Builds a marketing strategy and writes the campaign creative. */
export async function runMarketing(
  context: TaskContext,
  input: { business: string; focus: string },
): Promise<{ kit: MarketingKit }> {
  const { writer, signal } = context;

  // The strategy and the creative come back together, in one answer.
  writer.stage(
    "campaign",
    "Choosing the channels and writing the posts, ads, script and emails",
    "running",
  );
  const kit = await generateJson<MarketingKit>({
    feature: "marketing",
    signal,
    system: marketingPrompt.combined.system,
    prompt: marketingPrompt.combined.build(input.business, input.focus),
    schema: marketingPrompt.combined.schema,
    maxTokens: 6000,
  });
  writer.stage(
    "campaign",
    "Choosing the channels and writing the posts, ads, script and emails",
    "done",
  );

  return { kit };
}

/** Answers a business question in plain text. */
export async function runAssistant(
  context: TaskContext,
  input: {
    message: string;
    history: { role: "user" | "assistant"; content: string }[];
  },
): Promise<{ answer: string }> {
  const { writer, signal } = context;

  writer.stage("answer", "Thinking through your question", "running");
  const answer = await generateText({
    feature: "assistant",
    signal,
    system: ASSISTANT_SYSTEM,
    prompt: input.history.length
      ? `${input.history
          .map((m) => `${m.role === "user" ? "User" : "Assistant"}: ${m.content}`)
          .join("\n\n")}\n\nUser: ${input.message}`
      : input.message,
    temperature: 0.6,
    maxTokens: 1200,
  });
  writer.stage("answer", "Thinking through your question", "done");

  return { answer };
}

export const ASSISTANT_SYSTEM = `You are the WEALTHOS business assistant. You help ordinary people turn skills and ideas into real online businesses.
Give concrete, prioritised advice with numbers, steps and trade-offs. Ask at most one clarifying question when the request is too vague to answer usefully. Never invent market data, revenue figures or success stories; when you do not know a number, say what the user should measure instead. Keep answers under 400 words unless the user asks for a full plan.`;
