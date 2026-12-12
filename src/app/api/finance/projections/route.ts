import { z } from "zod";
import { and, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { projections } from "@/lib/schema";
import { fail, ok, parseBody, requireUser } from "@/lib/api";

const schema = z.object({
  type: z.enum(["revenue", "expense"]),
  category: z.string().min(1).max(80),
  amount: z.number().int().positive().max(1_000_000_000),
  month: z.string().regex(/^\d{4}-\d{2}$/, "Use a YYYY-MM month."),
});

export async function GET(request: Request) {
  try {
    const user = await requireUser();
    const month = new URL(request.url).searchParams.get("month");
    const rows = await db
      .select()
      .from(projections)
      .where(
        month
          ? and(eq(projections.userId, user.id), eq(projections.month, month))
          : eq(projections.userId, user.id),
      );
    return ok({ projections: rows });
  } catch (error) {
    return fail(error);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    const input = await parseBody(request, schema);
    const row = {
      id: crypto.randomUUID(),
      userId: user.id,
      type: input.type,
      category: input.category,
      amount: input.amount,
      currency: "INR",
      month: input.month,
      createdAt: new Date(),
    };
    await db.insert(projections).values(row);
    return ok({ projection: row }, { status: 201 });
  } catch (error) {
    return fail(error);
  }
}
