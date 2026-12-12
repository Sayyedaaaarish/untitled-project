import { z } from "zod";
import { generateJson } from "@/lib/ai";
import { ideasPrompt, type Idea } from "@/lib/ai-prompts";
import { allowAi, fail, ok, parseBody } from "@/lib/api";

const schema = z.object({
  skills: z.string().max(300).optional().default(""),
  interests: z.string().max(300).optional().default(""),
  budget: z.string().max(120).optional().default(""),
  time: z.string().max(120).optional().default(""),
  market: z.string().max(120).optional().default(""),
  count: z.number().int().min(1).max(3).optional().default(1),
});

export async function POST(request: Request) {
  try {
    const input = await parseBody(request, schema);
    await allowAi("ideas");

    const ideas: Idea[] = [];
    for (let i = 0; i < input.count; i++) {
      const idea = await generateJson<Idea>({
        system: ideasPrompt.system,
        prompt: ideasPrompt.build({ ...input, market: input.market }),
        schema: ideasPrompt.schema,
        temperature: 0.85,
      });
      ideas.push(idea);
    }
    return ok({ ideas });
  } catch (error) {
    return fail(error);
  }
}
