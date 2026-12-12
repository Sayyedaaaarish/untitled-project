import { z } from "zod";
import { generateJson } from "@/lib/ai";
import { marketingPrompt, type MarketingKit } from "@/lib/ai-prompts";
import { allowAi, fail, ok, parseBody } from "@/lib/api";

const schema = z.object({
  business: z.string().min(10, "Describe the business you are promoting."),
  focus: z.string().max(200).optional().default(""),
});

export async function POST(request: Request) {
  try {
    const input = await parseBody(request, schema);
    await allowAi("marketing");
    const kit = await generateJson<MarketingKit>({
      system: marketingPrompt.system,
      prompt: marketingPrompt.build(input.business, input.focus),
      schema: marketingPrompt.schema,
    });
    return ok({ kit });
  } catch (error) {
    return fail(error);
  }
}
