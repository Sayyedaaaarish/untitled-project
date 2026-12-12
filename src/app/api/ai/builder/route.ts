import { z } from "zod";
import { generateJson } from "@/lib/ai";
import { businessPlanPrompt, type BusinessPlan } from "@/lib/ai-prompts";
import { allowAi, fail, ok, parseBody } from "@/lib/api";

const schema = z.object({
  idea: z.string().min(10, "Describe your business idea in a sentence or two."),
});

export async function POST(request: Request) {
  try {
    const input = await parseBody(request, schema);
    await allowAi("builder");
    const plan = await generateJson<BusinessPlan>({
      system: businessPlanPrompt.system,
      prompt: businessPlanPrompt.build(input.idea),
      schema: businessPlanPrompt.schema,
    });
    return ok({ plan });
  } catch (error) {
    return fail(error);
  }
}
