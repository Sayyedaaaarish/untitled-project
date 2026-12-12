import { z } from "zod";
import { generateJson } from "@/lib/ai";
import { digitalProductPrompt, type DigitalProduct } from "@/lib/ai-prompts";
import { allowAi, fail, ok, parseBody } from "@/lib/api";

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
    const product = await generateJson<DigitalProduct>({
      system: digitalProductPrompt.system,
      prompt: digitalProductPrompt.build(input.topic, input.productType),
      schema: digitalProductPrompt.schema,
    });
    return ok({ product });
  } catch (error) {
    return fail(error);
  }
}
