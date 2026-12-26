import { z } from "zod";
import { aiStreamResponse } from "@/lib/ai-stream";
import { runLandingPage } from "@/lib/ai-tasks";
import { allowAi, fail, parseBody } from "@/lib/api";

const schema = z.object({
  business: z.string().min(10, "Describe the business the page is for."),
});

export async function POST(request: Request) {
  try {
    const input = await parseBody(request, schema);
    await allowAi("websites");

    return aiStreamResponse((writer) =>
      runLandingPage({ writer, signal: request.signal }, input),
    );
  } catch (error) {
    return fail(error);
  }
}
