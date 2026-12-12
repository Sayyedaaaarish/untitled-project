import "server-only";
import { eq, and } from "drizzle-orm";
import { db } from "./db";
import { usageCounters, purchases } from "./schema";
import { RAZORPAY_PROVIDER } from "./payments";

export type Plan = "free" | "pro";

export const PLAN_LIMITS: Record<
  Plan,
  { aiGenerationsPerMonth: number; savedProjects: number; label: string }
> = {
  free: { aiGenerationsPerMonth: 10, savedProjects: 25, label: "Free" },
  pro: { aiGenerationsPerMonth: 500, savedProjects: 1000, label: "Pro" },
};

/** The shared monthly allowance across every AI studio. */
export const AI_FEATURE = "ai";

export function currentMonth(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

/**
 * Reads the user's live plan.
 *
 * Pro is granted only by a real, captured Razorpay payment. Simulated (TEST)
 * purchases are ignored here, so a simulated checkout can never activate a paid
 * subscription.
 */
export async function getPlan(userId: string): Promise<Plan> {
  const rows = await db
    .select({
      status: purchases.status,
      currentEnd: purchases.currentEnd,
      type: purchases.type,
      provider: purchases.provider,
    })
    .from(purchases)
    .where(eq(purchases.userId, userId));

  const active = rows.find(
    (r) =>
      r.provider === RAZORPAY_PROVIDER &&
      r.type === "subscription" &&
      ["active", "authenticated"].includes(r.status) &&
      (!r.currentEnd || r.currentEnd.getTime() > Date.now()),
  );
  return active ? "pro" : "free";
}

export async function getUsage(userId: string, feature: string): Promise<number> {
  const rows = await db
    .select()
    .from(usageCounters)
    .where(
      and(
        eq(usageCounters.userId, userId),
        eq(usageCounters.feature, feature),
        eq(usageCounters.month, currentMonth()),
      ),
    );
  return rows[0]?.count ?? 0;
}

export async function incrementUsage(userId: string, feature: string): Promise<void> {
  const month = currentMonth();
  const rows = await db
    .select()
    .from(usageCounters)
    .where(
      and(
        eq(usageCounters.userId, userId),
        eq(usageCounters.feature, feature),
        eq(usageCounters.month, month),
      ),
    );
  if (rows[0]) {
    await db
      .update(usageCounters)
      .set({ count: rows[0].count + 1, updatedAt: new Date() })
      .where(eq(usageCounters.id, rows[0].id));
  } else {
    await db.insert(usageCounters).values({
      id: crypto.randomUUID(),
      userId,
      feature,
      month,
      count: 1,
    });
  }
}

export class PlanLimitError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "PlanLimitError";
  }
}

/**
 * Charges one AI generation against the shared monthly allowance and records
 * which studio used it, so the dashboard can show per-feature usage.
 */
export async function assertWithinLimit(userId: string, feature: string): Promise<Plan> {
  const plan = await getPlan(userId);
  const used = await getUsage(userId, AI_FEATURE);
  const limit = PLAN_LIMITS[plan].aiGenerationsPerMonth;
  if (used >= limit) {
    throw new PlanLimitError(
      plan === "free"
        ? `You have used all ${limit} free AI generations this month. Pro is coming soon and will raise this limit.`
        : `You have used all ${limit} AI generations this month.`,
    );
  }
  await incrementUsage(userId, AI_FEATURE);
  await incrementUsage(userId, feature);
  return plan;
}
