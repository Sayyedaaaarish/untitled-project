import { z } from "zod";
import { generateJson } from "@/lib/ai";
import { aiStreamResponse } from "@/lib/ai-stream";
import {
  digitalProductPrompt,
  type DigitalProduct,
  type DigitalProductConcept,
  type DigitalProductContent,
} from "@/lib/ai-prompts";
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

    return aiStreamResponse(async (writer) => {
      writer.stage("concept", "Shaping the cover, outline and pricing", "running");
      const concept = await generateJson<DigitalProductConcept>({
        system: digitalProductPrompt.concept.system,
        prompt: digitalProductPrompt.concept.build(input.topic, input.productType),
        schema: digitalProductPrompt.concept.schema,
      });
      writer.stage("concept", "Shaping the cover, outline and pricing", "done");

      writer.stage(
        "content",
        "Writing the sample section and launch checklist",
        "running",
      );
      const content = await generateJson<DigitalProductContent>({
        system: digitalProductPrompt.content.system,
        prompt: digitalProductPrompt.content.build(concept, input.topic),
        schema: digitalProductPrompt.content.schema,
      });
      writer.stage(
        "content",
        "Writing the sample section and launch checklist",
        "done",
      );

      const product: DigitalProduct = { ...concept, ...content };

      return { product };
    });
  } catch (error) {
    return fail(error);
  }
}
