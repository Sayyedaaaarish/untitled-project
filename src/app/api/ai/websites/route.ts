import { z } from "zod";
import { generateJson } from "@/lib/ai";
import { aiStreamResponse } from "@/lib/ai-stream";
import {
  landingPagePrompt,
  type LandingPage,
  type LandingPageCore,
  type LandingPageFinish,
} from "@/lib/ai-prompts";
import { allowAi, fail, parseBody } from "@/lib/api";

const schema = z.object({
  business: z.string().min(10, "Describe the business the page is for."),
});

export async function POST(request: Request) {
  try {
    const input = await parseBody(request, schema);
    await allowAi("websites");

    return aiStreamResponse(async (writer) => {
      writer.stage("copy", "Writing the headline and page sections", "running");
      const core = await generateJson<LandingPageCore>({
        system: landingPagePrompt.core.system,
        prompt: landingPagePrompt.core.build(input.business),
        schema: landingPagePrompt.core.schema,
      });
      writer.stage("copy", "Writing the headline and page sections", "done");

      writer.stage("finish", "Adding FAQs and design direction", "running");
      const finish = await generateJson<LandingPageFinish>({
        system: landingPagePrompt.finish.system,
        prompt: landingPagePrompt.finish.build(core, input.business),
        schema: landingPagePrompt.finish.schema,
      });
      writer.stage("finish", "Adding FAQs and design direction", "done");

      const page: LandingPage = { ...core, ...finish };
      return { page };
    });
  } catch (error) {
    return fail(error);
  }
}
