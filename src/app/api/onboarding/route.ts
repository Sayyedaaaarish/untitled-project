import { z } from "zod";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { onboardingProfiles } from "@/lib/schema";
import { fail, ok, parseBody, requireUser } from "@/lib/api";

const schema = z.object({
  goal: z.enum(["earn", "launch", "grow", "organise"]),
  stage: z.enum(["idea", "early", "revenue", "scaling"]),
  focus: z.enum(["ideas", "products", "websites", "marketing", "money"]),
  monthlyGoal: z.number().int().min(0).max(100_000_000),
});

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    const input = await parseBody(request, schema);
    const row = {
      userId: user.id,
      goal: input.goal,
      stage: input.stage,
      focus: input.focus,
      monthlyGoal: input.monthlyGoal * 100,
      completedAt: new Date(),
    };
    const [existing] = await db
      .select({ userId: onboardingProfiles.userId })
      .from(onboardingProfiles)
      .where(eq(onboardingProfiles.userId, user.id));
    if (existing) {
      await db
        .update(onboardingProfiles)
        .set(row)
        .where(eq(onboardingProfiles.userId, user.id));
    } else {
      await db.insert(onboardingProfiles).values(row);
    }
    return ok({ onboarding: row });
  } catch (error) {
    return fail(error);
  }
}
