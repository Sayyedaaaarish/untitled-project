import { z } from "zod";
import { and, gte, lt, eq, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { projections, transactions } from "@/lib/schema";
import { fail, ok, parseBody, requireUser } from "@/lib/api";

export function monthRange(month: string): { start: Date; end: Date } {
  const [y, m] = month.split("-").map(Number);
  const start = new Date(Date.UTC(y, m - 1, 1));
  const end = new Date(Date.UTC(y, m, 1));
  return { start, end };
}

export async function GET(request: Request) {
  try {
    const user = await requireUser();
    const month =
      new URL(request.url).searchParams.get("month") ??
      `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, "0")}`;
    const { start, end } = monthRange(month);

    const monthTx = await db
      .select()
      .from(transactions)
      .where(
        and(
          eq(transactions.userId, user.id),
          gte(transactions.occurredOn, start),
          lt(transactions.occurredOn, end),
        ),
      );

    const allTx = await db
      .select()
      .from(transactions)
      .where(eq(transactions.userId, user.id))
      .orderBy(transactions.occurredOn);

    const monthProj = await db
      .select()
      .from(projections)
      .where(and(eq(projections.userId, user.id), eq(projections.month, month)));

    const sum = (rows: { type: string; amount: number }[], type: string) =>
      rows.filter((r) => r.type === type).reduce((acc, r) => acc + r.amount, 0);

    const byCategory = (rows: { type: string; category: string; amount: number }[]) => {
      const map = new Map<string, { revenue: number; expenses: number }>();
      for (const row of rows) {
        const entry = map.get(row.category) ?? { revenue: 0, expenses: 0 };
        if (row.type === "revenue") entry.revenue += row.amount;
        else entry.expenses += row.amount;
        map.set(row.category, entry);
      }
      return Array.from(map.entries()).map(([category, v]) => ({ category, ...v }));
    };

    const monthlySeries = Array.from({ length: 6 }, (_, i) => {
      const d = new Date(Date.UTC(new Date().getUTCFullYear(), new Date().getUTCMonth() - (5 - i), 1));
      const key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
      const rows = allTx.filter((t) => {
        const k = `${t.occurredOn.getUTCFullYear()}-${String(t.occurredOn.getUTCMonth() + 1).padStart(2, "0")}`;
        return k === key;
      });
      return {
        month: key,
        revenue: sum(rows, "revenue"),
        expenses: sum(rows, "expenses"),
        profit: sum(rows, "revenue") - sum(rows, "expenses"),
      };
    });

    return ok({
      month,
      actual: {
        revenue: sum(monthTx, "revenue"),
        expenses: sum(monthTx, "expenses"),
        profit: sum(monthTx, "revenue") - sum(monthTx, "expenses"),
        count: monthTx.length,
        byCategory: byCategory(monthTx),
      },
      projection: {
        revenue: sum(monthProj, "revenue"),
        expenses: sum(monthProj, "expenses"),
        profit: sum(monthProj, "revenue") - sum(monthProj, "expenses"),
        byCategory: byCategory(monthProj),
      },
      series: monthlySeries,
      transactions: monthTx,
    });
  } catch (error) {
    return fail(error);
  }
}

const createSchema = z.object({
  type: z.enum(["revenue", "expense"]),
  category: z.string().min(1, "Add a category.").max(80),
  amount: z.number().int().positive("Enter an amount greater than zero.").max(1_000_000_000),
  note: z.string().max(300).optional().default(""),
  occurredOn: z.string().optional(),
});

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    const input = await parseBody(request, createSchema);
    const occurredOn = input.occurredOn ? new Date(input.occurredOn) : new Date();
    if (Number.isNaN(occurredOn.getTime())) {
      return ok({ error: "That date is not valid." }, { status: 400 });
    }
    const row = {
      id: crypto.randomUUID(),
      userId: user.id,
      type: input.type,
      category: input.category,
      amount: input.amount,
      currency: "INR",
      note: input.note,
      occurredOn,
      createdAt: new Date(),
    };
    await db.insert(transactions).values(row);
    return ok({ transaction: row }, { status: 201 });
  } catch (error) {
    return fail(error);
  }
}
