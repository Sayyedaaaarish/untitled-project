import { z } from "zod";
import { generateJson } from "@/lib/ai";
import { aiStreamResponse } from "@/lib/ai-stream";
import {
  marketingPrompt,
  type MarketingCreative,
  type MarketingKit,
  type MarketingStrategy,
} from "@/lib/ai-prompts";
import { allowAi, fail, parseBody } from "@/lib/api";

const schema = z.object({
  business: z.string().min(10, "Describe the business you are promoting."),
  focus: z.string().max(200).optional().default(""),
});

export async function POST(request: Request) {
  try {
    const input = await parseBody(request, schema);
    await allowAi("marketing");

    return aiStreamResponse(async (writer) => {
      writer.stage("strategy", "Choosing the channels and cadence", "running");
      const strategy = await generateJson<MarketingStrategy>({
        system: marketingPrompt.strategy.system,
        prompt: marketingPrompt.strategy.build(input.business, input.focus),
        schema: marketingPrompt.strategy.schema,
      });
      writer.stage("strategy", "Choosing the channels and cadence", "done");

      writer.stage(
        "creative",
        "Writing posts, ads, the video script and emails",
        "running",
      );
      const creative = await generateJson<MarketingCreative>({
        system: marketingPrompt.creative.system,
        prompt: marketingPrompt.creative.build(strategy, input.business),
        schema: marketingPrompt.creative.schema,
      });
      writer.stage(
        "creative",
        "Writing posts, ads, the video script and emails",
        "done",
      );

      const kit: MarketingKit = { ...strategy, ...creative };
      return { kit };
    });
  } catch (error) {
    return fail(error);
  }
}
