import { z } from "zod";
import { generateJson } from "@/lib/ai";
import { aiStreamResponse } from "@/lib/ai-stream";
import {
  businessPlanPrompt,
  type BusinessPlanCore,
  type BusinessPlan,
} from "@/lib/ai-prompts";
import { allowAi, fail, parseBody } from "@/lib/api";

const schema = z.object({
  idea: z.string().min(10, "Describe your business idea in a sentence or two."),
  ideaContext: z.string().max(8000).optional(),
});

export async function POST(request: Request) {
  try {
    const input = await parseBody(request, schema);
    await allowAi("builder");

    return aiStreamResponse(async (writer) => {
      writer.stage(
        "model",
        "Defining the business model, pricing and roadmap",
        "running",
      );
      const core = await generateJson<BusinessPlanCore>({
        system: businessPlanPrompt.core.system,
        prompt: businessPlanPrompt.core.build(input.idea, input.ideaContext),
        schema: businessPlanPrompt.core.schema,
        maxTokens: 4000,
      });
      writer.stage(
        "model",
        "Defining the business model, pricing and roadmap",
        "done",
      );

      writer.stage("days", "Writing your day-by-day launch plan", "running");
      const { dayByDayLaunchPlan } = await generateJson<
        Pick<BusinessPlan, "dayByDayLaunchPlan">
      >({
        system: businessPlanPrompt.dayByDay.system,
        prompt: businessPlanPrompt.dayByDay.build(core, input.idea),
        schema: businessPlanPrompt.dayByDay.schema,
        maxTokens: 4000,
      });
      writer.stage("days", "Writing your day-by-day launch plan", "done");

      writer.stage("finalise", "Assembling your launch plan", "running");
      const plan: BusinessPlan = { ...core, dayByDayLaunchPlan };
      writer.stage("finalise", "Assembling your launch plan", "done");

      return { plan };
    });
  } catch (error) {
    return fail(error);
  }
}
