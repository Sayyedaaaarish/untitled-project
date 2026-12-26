import { z } from "zod";
import { aiStreamResponse } from "@/lib/ai-stream";
import { runIdeas } from "@/lib/ai-tasks";
import { allowAi, fail, parseBody } from "@/lib/api";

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

    return aiStreamResponse((writer) =>
      runIdeas({ writer, signal: request.signal }, input),
    );
  } catch (error) {
    return fail(error);
  }
}
