import { z } from "zod";
import { generateJson } from "@/lib/ai";
import { aiStreamResponse } from "@/lib/ai-stream";
import {
  ideasPrompt,
  type Idea,
  type IdeaCore,
  type IdeaPlaybook,
} from "@/lib/ai-prompts";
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

    return aiStreamResponse(async (writer) => {
      const ideas: Idea[] = [];

      for (let i = 0; i < input.count; i++) {
        const suffix = input.count > 1 ? ` ${i + 1} of ${input.count}` : "";

        writer.stage(`read${i}`, "Reading your skills and constraints", "running");
        const corePrompt = ideasPrompt.core.build({ ...input, market: input.market });
        writer.stage(`read${i}`, "Reading your skills and constraints", "done");

        writer.stage(`ideate${i}`, `Generating the business idea${suffix}`, "running");
        const core = await generateJson<IdeaCore>({
          system: ideasPrompt.core.system,
          prompt: corePrompt,
          schema: ideasPrompt.core.schema,
          temperature: 0.85,
          maxTokens: 3000,
        });
        writer.stage(`ideate${i}`, `Generating the business idea${suffix}`, "done");

        writer.stage(
          `playbook${i}`,
          `Building the 7-day launch playbook${suffix}`,
          "running",
        );
        const playbook = await generateJson<IdeaPlaybook>({
          system: ideasPrompt.playbook.system,
          prompt: ideasPrompt.playbook.build(core, { ...input, market: input.market }),
          schema: ideasPrompt.playbook.schema,
          temperature: 0.7,
          maxTokens: 5000,
        });
        writer.stage(
          `playbook${i}`,
          `Building the 7-day launch playbook${suffix}`,
          "done",
        );

        writer.stage(`finalise${i}`, "Checking the numbers and risks", "running");
        ideas.push({ ...core, ...playbook });
        writer.stage(`finalise${i}`, "Checking the numbers and risks", "done");
      }

      return { ideas };
    });
  } catch (error) {
    return fail(error);
  }
}
