import { z } from "zod";
import { aiStreamResponse } from "@/lib/ai-stream";
import { runDigitalProduct } from "@/lib/ai-tasks";
import { allowAi, fail, parseBody } from "@/lib/api";

const schema = z.object({
  topic: z.string().min(3, "Give the product a topic."),
  productType: z
    .enum(["ebook", "template", "guide", "planner", "course", "toolkit"])
    .default("ebook"),
});

export async function POST(request: Request) {
  try {
    const input = await parseBody(request, schema);
    await allowAi("products");

    return aiStreamResponse((writer) =>
      runDigitalProduct({ writer, signal: request.signal }, input),
    );
  } catch (error) {
    return fail(error);
  }
}
