import { z } from "zod";
import { and, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { monthlyTargets } from "@/lib/schema";
import { fail, ok, parseBody, requireUser } from "@/lib/api";

const schema = z.object({
  month: z.string().regex(/^\d{4}-\d{2}$/, "Use a YYYY-MM month."),
  revenueTarget: z.number().int().min(0).max(1_000_000_000).optional().default(0),
  profitTarget: z.number().int().min(0).max(1_000_000_000).optional().default(0),
});

export async function GET(request: Request) {
  try {
    const user = await requireUser();
    const month = new URL(request.url).searchParams.get("month");
    const rows = await db
      .select()
      .from(monthlyTargets)
      .where(
        month
          ? and(eq(monthlyTargets.userId, user.id), eq(monthlyTargets.month, month))
          : eq(monthlyTargets.userId, user.id),
      );
    return ok({ targets: rows });
  } catch (error) {
    return fail(error);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    const input = await parseBody(request, schema);
    const [existing] = await db
      .select()
      .from(monthlyTargets)
      .where(
        and(eq(monthlyTargets.userId, user.id), eq(monthlyTargets.month, input.month)),
      );
    if (existing) {
      await db
        .update(monthlyTargets)
        .set({
          revenueTarget: input.revenueTarget,
          profitTarget: input.profitTarget,
        })
        .where(and(eq(monthlyTargets.id, existing.id), eq(monthlyTargets.userId, user.id)));
      return ok({ target: { ...existing, ...input } });
    }
    const row = {
      id: crypto.randomUUID(),
      userId: user.id,
      month: input.month,
      revenueTarget: input.revenueTarget,
      profitTarget: input.profitTarget,
      createdAt: new Date(),
    };
    await db.insert(monthlyTargets).values(row);
    return ok({ target: row }, { status: 201 });
  } catch (error) {
    return fail(error);
  }
}
