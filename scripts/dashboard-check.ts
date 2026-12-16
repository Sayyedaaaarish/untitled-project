/**
 * Ad-hoc check of the dashboard command-center data.
 *
 * Creates a throwaway account, records a few real entries across months and
 * prints what the insights endpoint returns, then removes the account.
 */
import { Pool } from "pg";
import { readFile } from "node:fs/promises";

const BASE = process.env.BETA_TEST_BASE_URL ?? "http://localhost:4000";

async function envValue(name: string) {
  const raw = await readFile(new URL("../.env", import.meta.url), "utf8");
  const line = raw.split("\n").find((entry) => entry.startsWith(`${name}=`));
  if (!line) throw new Error(`${name} is not set.`);
  return line.slice(name.length + 1).trim();
}

const email = `dash-${Date.now()}@example.com`;
const password = "Str0ngPass!234";

const res = await fetch(`${BASE}/api/auth/sign-up/email`, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ email, password, name: "Dash Tester" }),
});
if (!res.ok) throw new Error(`sign-up failed: ${res.status} ${await res.text()}`);
const cookie = res.headers.get("set-cookie")!.split(";")[0];

async function post(path: string, body: unknown) {
  const r = await fetch(`${BASE}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", cookie },
    body: JSON.stringify(body),
  });
  return { status: r.status, body: await r.text() };
}

async function get(path: string) {
  const r = await fetch(`${BASE}${path}`, { headers: { cookie } });
  return { status: r.status, body: await r.text() };
}

const now = new Date();
const months = [-2, -1, 0].map((offset) => {
  const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + offset, 1));
  return {
    key: `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`,
    date: `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}-12`,
  };
});

for (const [index, month] of months.entries()) {
  await post("/api/finance", {
    type: "revenue",
    category: "Course sales",
    amount: 120000 + index * 40000,
    note: "Test revenue",
    occurredOn: month.date,
  });
  await post("/api/finance", {
    type: "expense",
    category: "Ads",
    amount: 25000 + index * 5000,
    occurredOn: month.date,
  });
}

await post("/api/finance/targets", {
  month: months[2].key,
  revenueTarget: 500000,
  profitTarget: 300000,
});

const insights = await get("/api/finance/insights");
console.log("insights status:", insights.status);
const parsed = JSON.parse(insights.body) as Record<string, unknown>;
console.log("totals:", JSON.stringify(parsed.totals));
console.log("timeline:", JSON.stringify(parsed.timeline));
console.log("insights:", JSON.stringify(parsed.insights, null, 2));
console.log("history months with data:", ((parsed.history as { count: number }[]) ?? []).filter((h) => h.count > 0).length);
console.log("activity count:", ((parsed.activity as unknown[]) ?? []).length);

const finance = await get(`/api/finance?month=${months[2].key}`);
console.log("finance status:", finance.status, finance.body.slice(0, 200));

// cleanup
const pool = new Pool({ connectionString: await envValue("DATABASE_URL") });
await pool.query("delete from transactions where user_id = (select id from \"user\" where email = $1)", [email]);
await pool.query("delete from monthly_targets where user_id = (select id from \"user\" where email = $1)", [email]);
await pool.query("delete from \"user\" where email = $1", [email]);
await pool.end();
console.log("cleaned up", email);
