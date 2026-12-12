import { z } from "zod";
import { fail, ok, requireUser } from "@/lib/api";
import { AI_FEATURE, PLAN_LIMITS, currentMonth, getPlan, getUsage } from "@/lib/limits";

export async function GET() {
  try {
    const user = await requireUser();
    const plan = await getPlan(user.id);
    const features = ["ideas", "builder", "products", "websites", "marketing", "assistant"];
    const usage: Record<string, number> = {};
    for (const feature of features) {
      usage[feature] = await getUsage(user.id, feature);
    }
    const used = await getUsage(user.id, AI_FEATURE);
    return ok({
      plan,
      month: currentMonth(),
      limit: PLAN_LIMITS[plan].aiGenerationsPerMonth,
      used,
      usage,
    });
  } catch (error) {
    return fail(error);
  }
}
