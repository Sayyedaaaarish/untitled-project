import { and, asc, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { monthlyTargets, transactions } from "@/lib/schema";
import { fail, ok, requireUser } from "@/lib/api";
import { formatInr } from "@/lib/format";
import { generateJson } from "@/lib/ai";
import type { HistoryPoint, Insight } from "@/lib/finance-types";

const HISTORY_MONTHS = 12;

type Row = {
  id: string;
  type: string;
  category: string;
  amount: number;
  note: string | null;
  occurredOn: Date;
};

function monthKey(date: Date) {
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
}

function monthLabel(month: string) {
  const [y, m] = month.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString("en-IN", {
    month: "short",
    year: "2-digit",
    timeZone: "UTC",
  });
}

function pct(value: number) {
  const rounded = Math.round(value * 10) / 10;
  return `${rounded > 0 ? "+" : ""}${rounded}%`;
}

/**
 * Builds the insight list from the entries the user actually recorded.
 * Every figure below comes from the transaction table, nothing is estimated,
 * projected or filled in as a placeholder.
 */
function buildInsights(input: {
  history: HistoryPoint[];
  activeMonths: HistoryPoint[];
  categories: { category: string; revenue: number; expenses: number }[];
  target: { revenueTarget: number; profitTarget: number } | null;
  currentMonth: string;
}): Insight[] {
  const { history, activeMonths, categories, target, currentMonth } = input;
  const insights: Insight[] = [];
  const total = activeMonths.reduce(
    (acc, m) => ({
      revenue: acc.revenue + m.revenue,
      expenses: acc.expenses + m.expenses,
      profit: acc.profit + m.profit,
    }),
    { revenue: 0, expenses: 0, profit: 0 },
  );

  if (!activeMonths.length) {
    return [
      {
        id: "no-data",
        title: "No entries to analyse yet",
        body: "Record a payment received or a cost paid and this panel will turn your own numbers into observations. WEALTHOS never fills these in with examples.",
        tone: "neutral",
      },
    ];
  }

  const current = history.find((m) => m.month === currentMonth) ?? activeMonths.at(-1)!;
  const previous = history.filter((m) => m.month < currentMonth && m.count > 0).at(-1) ?? null;

  if (previous && previous.revenue > 0 && current.revenue > 0) {
    const change = ((current.revenue - previous.revenue) / previous.revenue) * 100;
    insights.push({
      id: "momentum",
      title: change >= 0 ? "Revenue is climbing" : "Revenue dipped",
      body: `Revenue for ${monthLabel(current.month)} is ${formatInr(current.revenue)} against ${formatInr(previous.revenue)} in ${monthLabel(previous.month)}, a change of ${pct(change)}.`,
      tone: change >= 0 ? "positive" : "negative",
    });
  } else if (current.revenue > 0 && !previous) {
    insights.push({
      id: "first-revenue",
      title: "First revenue on record",
      body: `${formatInr(current.revenue)} was recorded in ${monthLabel(current.month)}. Add another month of entries and this panel starts comparing trends.`,
      tone: "positive",
    });
  }

  if (current.revenue > 0) {
    const margin = (current.profit / current.revenue) * 100;
    insights.push({
      id: "margin",
      title: margin >= 0 ? "Margin held this month" : "Costs outran revenue",
      body: `Profit of ${formatInr(current.profit)} on ${formatInr(current.revenue)} revenue puts your margin at ${Math.round(margin)}% for ${monthLabel(current.month)}.`,
      tone: margin >= 0 ? "positive" : "negative",
    });
  }

  const topExpense = [...categories]
    .filter((c) => c.expenses > 0)
    .sort((a, b) => b.expenses - a.expenses)[0];
  if (topExpense && total.expenses > 0) {
    const share = (topExpense.expenses / total.expenses) * 100;
    insights.push({
      id: "cost-concentration",
      title: `${topExpense.category} leads your spending`,
      body: `${formatInr(topExpense.expenses)} of ${formatInr(total.expenses)} recorded costs came from ${topExpense.category}, ${Math.round(share)}% of everything you have logged.`,
      tone: share >= 60 ? "negative" : "neutral",
    });
  }

  if (target && target.revenueTarget > 0) {
    const reached = current.revenue >= target.revenueTarget;
    const progress = Math.min(100, Math.round((current.revenue / target.revenueTarget) * 100));
    insights.push({
      id: "target-pace",
      title: reached ? "Revenue target reached" : "Revenue target in progress",
      body: `${formatInr(current.revenue)} of the ${formatInr(target.revenueTarget)} revenue target for ${monthLabel(current.month)}, ${progress}% of the way there.`,
      tone: reached ? "positive" : "neutral",
    });
  }

  const best = [...activeMonths].sort((a, b) => b.revenue - a.revenue)[0];
  if (best && best.revenue > 0 && best.month !== current.month) {
    insights.push({
      id: "best-month",
      title: "Your strongest month so far",
      body: `${monthLabel(best.month)} brought in ${formatInr(best.revenue)}, the highest revenue of any month you have recorded.`,
      tone: "positive",
    });
  }

  const profitable = activeMonths.filter((m) => m.profit > 0).length;
  insights.push({
    id: "consistency",
    title: "Consistency across your records",
    body: `${profitable} of your ${activeMonths.length} recorded ${activeMonths.length === 1 ? "month was" : "months were"} profitable, with ${formatInr(total.revenue)} revenue and ${formatInr(total.expenses)} costs logged in total.`,
    tone: profitable === activeMonths.length ? "positive" : "neutral",
  });

  return insights;
}

/**
 * Asks the AI provider to sharpen the wording of insights that were already
 * calculated from real entries. Every number in the reply must exist in the
 * source data, otherwise the computed insight is kept instead.
 */
async function enrichWithAi(
  insights: Insight[],
  facts: string,
  signal?: AbortSignal,
): Promise<{ insights: Insight[]; source: "ai" | "computed"; status: "ok" | "unavailable" }> {
  const allowed = new Set<string>();
  const numbers = facts.match(/[\d.,%]+/g) ?? [];
  for (const n of numbers) allowed.add(n.replace(/[,\s]/g, ""));
  for (const n of facts.match(/[\d,\s]+/g) ?? []) allowed.add(n.replace(/[,\s]/g, ""));

  try {
    const result = await generateJson<{ insights: { title: string; body: string }[] }>({
      feature: "finance-insights",
      signal,
      system:
        "You are a business analyst for a founder's dashboard. You rewrite factual observations into short, plain, second-person insights. Use only the figures present in the facts you are given, never introduce a number that is not there, never estimate, never invent a metric, and never give generic advice that is not supported by a fact.",
      prompt: `Facts (computed from the founder's own records):\n${facts}\n\nObservations:\n${insights.map((i) => `- ${i.title}: ${i.body}`).join("\n")}\n\nRewrite each observation. Keep the same count and the same order. Titles max 60 characters, bodies max 220 characters. Return the same numbers as the facts.`,
      schema: {
        type: "object",
        properties: {
          insights: {
            type: "array",
            items: {
              type: "object",
              properties: {
                title: { type: "string" },
                body: { type: "string" },
              },
              required: ["title", "body"],
            },
          },
        },
        required: ["insights"],
      },
      temperature: 0.3,
      maxTokens: 900,
    });

    const list = result?.insights;
    if (!Array.isArray(list) || list.length !== insights.length) {
      return { insights, source: "computed", status: "ok" };
    }

    const hasOnlyKnownNumbers = (text: string) => {
      const found = text.match(/[\d][\d.,\s]*%?/g) ?? [];
      if (!found.length) return true;
      return found.every((token) => {
        const cleaned = token.replace(/[,\s]/g, "").replace(/%$/, "");
        if (!cleaned) return true;
        if (allowed.has(cleaned)) return true;
        return [...allowed].some((a) => a !== "" && a.endsWith(cleaned));
      });
    };

    const merged = insights.map((insight, index) => {
      const candidate = list[index];
      if (!candidate?.body || !candidate?.title) return insight;
      if (!hasOnlyKnownNumbers(candidate.body) || !hasOnlyKnownNumbers(candidate.title)) {
        return insight;
      }
      return {
        ...insight,
        title: candidate.title.slice(0, 90),
        body: candidate.body.slice(0, 400),
      };
    });

    return { insights: merged, source: "ai", status: "ok" };
  } catch {
    return { insights, source: "computed", status: "unavailable" };
  }
}

export async function GET(request: Request) {
  try {
    const user = await requireUser();
    const url = new URL(request.url);
    const wantsAi = url.searchParams.get("ai") === "1";

    const now = new Date();
    const currentMonth = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, "0")}`;

    const rows = (await db
      .select({
        id: transactions.id,
        type: transactions.type,
        category: transactions.category,
        amount: transactions.amount,
        note: transactions.note,
        occurredOn: transactions.occurredOn,
      })
      .from(transactions)
      .where(eq(transactions.userId, user.id))
      .orderBy(asc(transactions.occurredOn))) as Row[];

    const targetRows = await db
      .select({
        revenueTarget: monthlyTargets.revenueTarget,
        profitTarget: monthlyTargets.profitTarget,
      })
      .from(monthlyTargets)
      .where(
        and(eq(monthlyTargets.userId, user.id), eq(monthlyTargets.month, currentMonth)),
      );

    const history: HistoryPoint[] = Array.from({ length: HISTORY_MONTHS }, (_, i) => {
      const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - (HISTORY_MONTHS - 1 - i), 1));
      const key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
      const monthRows = rows.filter((r) => monthKey(r.occurredOn) === key);
      const revenue = monthRows
        .filter((r) => r.type === "revenue")
        .reduce((acc, r) => acc + r.amount, 0);
      const expenses = monthRows
        .filter((r) => r.type === "expense")
        .reduce((acc, r) => acc + r.amount, 0);
      return {
        month: key,
        label: monthLabel(key),
        revenue,
        expenses,
        profit: revenue - expenses,
        count: monthRows.length,
      };
    });

    const activeMonths = history.filter((m) => m.count > 0);

    const categoryMap = new Map<string, { category: string; revenue: number; expenses: number }>();
    for (const row of rows) {
      const entry = categoryMap.get(row.category) ?? {
        category: row.category,
        revenue: 0,
        expenses: 0,
      };
      if (row.type === "revenue") entry.revenue += row.amount;
      else entry.expenses += row.amount;
      categoryMap.set(row.category, entry);
    }
    const categories = [...categoryMap.values()].sort(
      (a, b) => b.revenue + b.expenses - (a.revenue + a.expenses),
    );

    const target = targetRows[0] ?? null;
    const computed = buildInsights({
      history,
      activeMonths,
      categories,
      target,
      currentMonth,
    });

    const timeline = (() => {
      const items: { id: string; label: string; detail: string; date: string; kind: string }[] = [];
      if (!rows.length) return items;

      const first = rows[0];
      items.push({
        id: "first-entry",
        label: "First entry recorded",
        detail: `${first.type === "revenue" ? "Revenue" : "Expense"} of ${formatInr(first.amount)} in ${first.category}.`,
        date: first.occurredOn.toISOString(),
        kind: "start",
      });

      const firstRevenue = rows.find((r) => r.type === "revenue");
      if (firstRevenue) {
        items.push({
          id: "first-revenue",
          label: "First revenue",
          detail: `${formatInr(firstRevenue.amount)} received for ${firstRevenue.category}.`,
          date: firstRevenue.occurredOn.toISOString(),
          kind: "revenue",
        });
      }

      const best = [...activeMonths].sort((a, b) => b.revenue - a.revenue)[0];
      if (best && best.revenue > 0) {
        const bestRows = rows.filter((r) => monthKey(r.occurredOn) === best.month);
        items.push({
          id: "best-month",
          label: "Strongest revenue month",
          detail: `${monthLabel(best.month)} recorded ${formatInr(best.revenue)} across ${best.count} entries.`,
          date: `${best.month}-01T00:00:00.000Z`,
          kind: "growth",
        });
      }

      const firstProfitable = activeMonths.find((m) => m.profit > 0);
      if (firstProfitable) {
        items.push({
          id: "first-profitable",
          label: "First profitable month",
          detail: `${monthLabel(firstProfitable.month)} closed at ${formatInr(firstProfitable.profit)} profit.`,
          date: `${firstProfitable.month}-01T00:00:00.000Z`,
          kind: "profit",
        });
      }

      const largest = [...rows].sort((a, b) => b.amount - a.amount)[0];
      if (largest && largest.id !== first.id) {
        items.push({
          id: "largest-entry",
          label: "Largest single entry",
          detail: `${formatInr(largest.amount)}, ${largest.type === "revenue" ? "revenue" : "expense"} in ${largest.category}.`,
          date: largest.occurredOn.toISOString(),
          kind: "peak",
        });
      }

      const last = rows[rows.length - 1];
      items.push({
        id: "latest-entry",
        label: "Most recent entry",
        detail: `${last.type === "revenue" ? "Revenue" : "Expense"} of ${formatInr(last.amount)} in ${last.category}.`,
        date: last.occurredOn.toISOString(),
        kind: "latest",
      });

      return items.sort((a, b) => a.date.localeCompare(b.date));
    })();

    const activity = [...rows]
      .sort((a, b) => b.occurredOn.getTime() - a.occurredOn.getTime())
      .slice(0, 12)
      .map((r) => ({
        id: r.id,
        type: r.type,
        category: r.category,
        amount: r.amount,
        note: r.note,
        occurredOn: r.occurredOn.toISOString(),
      }));

    const totals = {
      revenue: activeMonths.reduce((acc, m) => acc + m.revenue, 0),
      expenses: activeMonths.reduce((acc, m) => acc + m.expenses, 0),
      profit: activeMonths.reduce((acc, m) => acc + m.profit, 0),
      count: rows.length,
      monthsActive: activeMonths.length,
      firstEntryOn: rows[0]?.occurredOn.toISOString() ?? null,
      lastEntryOn: rows[rows.length - 1]?.occurredOn.toISOString() ?? null,
    };

    let insights = computed;
    let source: "ai" | "computed" = "computed";
    let aiStatus: "ok" | "unavailable" | "not-requested" = "not-requested";
    if (wantsAi) {
      const facts = [
        `Total recorded revenue: ${formatInr(totals.revenue)}`,
        `Total recorded expenses: ${formatInr(totals.expenses)}`,
        `Total recorded profit: ${formatInr(totals.profit)}`,
        `Entries recorded: ${totals.count}`,
        `Months with entries: ${totals.monthsActive}`,
        ...activeMonths.map(
          (m) =>
            `${monthLabel(m.month)}: revenue ${formatInr(m.revenue)}, expenses ${formatInr(m.expenses)}, profit ${formatInr(m.profit)}, entries ${m.count}`,
        ),
      ].join("\n");
      const enriched = await enrichWithAi(computed, facts, request.signal);
      insights = enriched.insights;
      source = enriched.source;
      aiStatus = enriched.status;
    }

    return ok({
      history,
      activeMonths,
      categories,
      totals,
      timeline,
      activity,
      insights,
      source,
      aiStatus,
      target,
    });
  } catch (error) {
    return fail(error);
  }
}
