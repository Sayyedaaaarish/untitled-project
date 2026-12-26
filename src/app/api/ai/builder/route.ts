import { z } from "zod";
import { aiStreamResponse } from "@/lib/ai-stream";
import { runBusinessPlan } from "@/lib/ai-tasks";
import { allowAi, fail, parseBody } from "@/lib/api";

const schema = z.object({
  idea: z.string().min(10, "Describe your business idea in a sentence or two."),
  ideaContext: z.string().max(8000).optional(),
});

export async function POST(request: Request) {
  try {
    const input = await parseBody(request, schema);
    await allowAi("builder");

    return aiStreamResponse((writer) =>
      runBusinessPlan({ writer, signal: request.signal }, input),
    );
  } catch (error) {
    return fail(error);
  }
}
