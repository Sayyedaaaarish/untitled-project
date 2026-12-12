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

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const user = await requireUser();
    const { id } = await params;
    await db
      .delete(projections)
      .where(and(eq(projections.id, id), eq(projections.userId, user.id)));
    return ok({ deleted: true });
  } catch (error) {
    return fail(error);
  }
}
