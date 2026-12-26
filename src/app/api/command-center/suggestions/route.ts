import { generateText } from "@/lib/ai";
import { aiStreamResponse } from "@/lib/ai-stream";
import { allowAi, fail, requireUser } from "@/lib/api";
import { describeBusiness, getCommandCenterData, nextSteps } from "@/lib/command-center";

const SYSTEM = `You are the WEALTHOS Command Center. You look at a founder's own saved work and tell them the three most useful next moves.

Rules you never break:
- Use only the facts given to you. Never invent revenue, customers, progress, milestones or achievements.
- If the facts are thin, say what to do first rather than inventing context.
- Be specific and practical, with concrete steps they can take today.
- Never claim the business has grown, succeeded or reached a milestone unless the given facts say so.
- Keep it under 220 words. Number the suggestions.`;

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    await allowAi("assistant");

    return aiStreamResponse(async (writer) => {
      writer.stage("read", "Reading your saved business", "running");
      const data = await getCommandCenterData(user.id);
      const steps = nextSteps(data);
      writer.stage("read", "Reading your saved business", "done");

      writer.stage("advice", "Working out your next moves", "running");
      const suggestions = await generateText({
        feature: "command-center",
        signal: request.signal,
        system: SYSTEM,
        prompt: [
          describeBusiness(data),
          "",
          "Next steps the platform has already worked out from those facts:",
          ...steps.map((step) => `- ${step.title}: ${step.detail}`),
          "",
          "Give three prioritised next moves for this founder, written as short numbered points with one or two sentences each.",
        ].join("\n"),
        temperature: 0.6,
        maxTokens: 900,
      });
      writer.stage("advice", "Working out your next moves", "done");

      return { suggestions };
    });
  } catch (error) {
    return fail(error);
  }
}
