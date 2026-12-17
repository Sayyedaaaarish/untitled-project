import { z } from "zod";
import { saveOnboarding } from "@/lib/onboarding";
import { fail, ok, parseBody, requireUser } from "@/lib/api";

const schema = z.object({
  goal: z.enum(["earn", "launch", "grow", "organise"]).optional(),
  stage: z.enum(["idea", "early", "revenue", "scaling"]).optional(),
  focus: z.enum(["ideas", "products", "websites", "marketing", "money"]).optional(),
  monthlyGoal: z.number().int().min(0).max(100_000_000).optional(),
  founderName: z.string().max(80).optional(),
  founderFocus: z.string().max(400).optional(),
  completed: z.boolean().optional(),
  skipped: z.boolean().optional(),
  tourCompleted: z.boolean().optional(),
});

/**
 * Saves the preferences a person chose during onboarding.
 *
 * The record is written against the signed-in user id only, so one account can
 * never read or overwrite another's answers.
 */
export async function POST(request: Request) {
  try {
    const user = await requireUser();
    const input = await parseBody(request, schema);
    const profile = await saveOnboarding(user.id, {
      goal: input.goal ?? undefined,
      stage: input.stage ?? undefined,
      focus: input.focus ?? undefined,
      monthlyGoal:
        input.monthlyGoal === undefined ? undefined : input.monthlyGoal * 100,
      founderName: input.founderName ?? undefined,
      founderFocus: input.founderFocus ?? undefined,
      completed: input.completed,
      skipped: input.skipped,
      tourCompleted: input.tourCompleted,
    });
    return ok({ onboarding: profile });
  } catch (error) {
    return fail(error);
  }
}
