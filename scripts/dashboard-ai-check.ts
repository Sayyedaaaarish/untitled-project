/**
 * Checks that the AI insight pass answers with real-data wording and never
 * falls back to invented numbers.
 *
 *   bun run scripts/dashboard-ai-check.ts
 */
import { Pool } from "pg";
import { readFile } from "node:fs/promises";

const BASE = process.env.BETA_TEST_BASE_URL ?? "http://localhost:4000";
const email = `aicheck-${Date.now()}@example.com`;
const password = "SI_SECRET_PASSWORD_3LQ8ZP2R";

async function envValue(name: string) {
  const raw = await readFile(new URL("../.env", import.meta.url), "utf8");
  const line = raw.split("\n").find((entry) => entry.startsWith(`${name}=`));
  if (!line) throw new Error(`${name} is not set.`);
  return line.slice(name.length + 1).trim();
}

const signUp = await fetch(`${BASE}/api/auth/sign-up/email`, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ email, password, name: "AI Checker" }),
});
const cookie = signUp.headers.get("set-cookie")!.split(";")[0];

async function post(path: string, body: unknown) {
  await fetch(`${BASE}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", cookie },
    body: JSON.stringify(body),
  });
}

const now = new Date();
for (const offset of [-1, 0]) {
  const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + offset, 1));
  const key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
  await post("/api/finance", {
    type: "revenue",
    category: "Consulting",
    amount: 500000 + offset * 200000,
    occurredOn: `${key}-09`,
  });
  await post("/api/finance", {
    type: "expense",
    category: "Travel",
    amount: 120000,
    occurredOn: `${key}-09`,
  });
}

const started = Date.now();
const res = await fetch(`${BASE}/api/finance/insights?ai=1`, { headers: { cookie } });
const payload = (await res.json()) as { source?: string; aiStatus?: string; insights?: { title: string; body: string }[]; error?: string };
console.log("status:", res.status, "in", Date.now() - started, "ms");
console.log("source:", payload.source, "aiStatus:", payload.aiStatus, "error:", payload.error ?? "none");
for (const insight of payload.insights ?? []) {
  console.log(`- ${insight.title}: ${insight.body}`);
}

const pool = new Pool({ connectionString: await envValue("DATABASE_URL") });
await pool.query("delete from transactions where user_id = (select id from \"user\" where email = $1)", [email]);
await pool.query("delete from \"user\" where email = $1", [email]);
await pool.end();
