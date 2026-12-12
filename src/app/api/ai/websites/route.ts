import { z } from "zod";
import { generateJson } from "@/lib/ai";
import { landingPagePrompt, type LandingPage } from "@/lib/ai-prompts";
import { allowAi, fail, ok, parseBody } from "@/lib/api";

const schema = z.object({
  business: z.string().min(10, "Describe the business the page is for."),
});

export async function POST(request: Request) {
  try {
    const input = await parseBody(request, schema);
    await allowAi("websites");
    const page = await generateJson<LandingPage>({
      system: landingPagePrompt.system,
      prompt: landingPagePrompt.build(input.business),
      schema: landingPagePrompt.schema,
    });
    return ok({ page });
  } catch (error) {
    return fail(error);
  }
}
