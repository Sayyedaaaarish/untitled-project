import { z } from "zod";
import { aiStreamResponse } from "@/lib/ai-stream";
import { runMarketing } from "@/lib/ai-tasks";
import { allowAi, fail, parseBody } from "@/lib/api";

const schema = z.object({
  business: z.string().min(10, "Describe the business you are promoting."),
  focus: z.string().max(200).optional().default(""),
});

export async function POST(request: Request) {
  try {
    const input = await parseBody(request, schema);
    await allowAi("marketing");

    return aiStreamResponse((writer) =>
      runMarketing({ writer, signal: request.signal }, input),
    );
  } catch (error) {
    return fail(error);
  }
}
