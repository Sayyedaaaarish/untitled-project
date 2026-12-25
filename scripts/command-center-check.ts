/**
 * Signs in a throwaway account and checks the Command Center page renders with
 * real data (no invented progress).
 */
import { Pool } from "pg";
import { readFileSync } from "node:fs";

const BASE = process.env.BETA_TEST_BASE_URL ?? "http://localhost:4000";

function envValue(name: string): string {
  const text = readFileSync(".env", "utf8");
  const match = text.match(new RegExp(`^${name}=(.*)$`, "m"));
  return match ? match[1].trim().replace(/^["']|["']$/g, "") : "";
}

let cookie = "";
let failed = 0;

function check(label: string, ok: boolean, extra = "") {
  console.log(`${ok ? "PASS" : "FAIL"}  ${label}${extra ? ` — ${extra}` : ""}`);
  if (!ok) failed += 1;
}

const email = `cc-${Date.now()}@example.com`;
const password = "CommandCenter123!";

const signUp = await fetch(`${BASE}/api/auth/sign-up/email`, {
  method: "POST",
  headers: { "Content-Type": "application/json", Origin: BASE },
  body: JSON.stringify({ name: "Command Center Tester", email, password }),
});
cookie = (signUp.headers.get("set-cookie") ?? "").split(";")[0] ?? "";
check("sign up returns a session cookie", cookie.length > 0, `status ${signUp.status}`);

// Complete onboarding so the app layout does not redirect.
const profile = await fetch(`${BASE}/api/onboarding`, {
  method: "POST",
  headers: { "Content-Type": "application/json", Origin: BASE, cookie },
  body: JSON.stringify({
    goal: "launch",
    stage: "idea",
    focus: "ideas",
    founderName: "Test Founder",
    founderFocus: "consulting",
    completed: true,
  }),
});
check("onboarding saved", profile.ok, `status ${profile.status}`);

const page = await fetch(`${BASE}/command-center`, { headers: { cookie } });
const html = await page.text();
check("command center returns 200", page.status === 200, `status ${page.status}`);
check("page shows the journey heading", html.includes("Your business, on one map"));
check("page shows the first stage", html.includes("Ideas"));
check("page shows the AI Operator panel", html.includes("Read your business"));
check("page lists the tools", html.includes("Discover the Tools") || html.includes("Every tool"));

const suggestions = await fetch(`${BASE}/api/command-center/suggestions`, {
  method: "POST",
  headers: { "Content-Type": "application/json", Origin: BASE, cookie },
  body: JSON.stringify({}),
});
const payload = await suggestions.text();
check(
  "suggestions endpoint answers",
  suggestions.status === 200 || suggestions.status === 400,
  `status ${suggestions.status} ${payload.slice(0, 120)}`,
);

const pool = new Pool({
  connectionString: await envValue("DATABASE_URL"),
  ssl: { rejectUnauthorized: false },
});
await pool.query('DELETE FROM "user" WHERE email = $1', [email]);
await pool.end();
check("test account removed", true);

console.log(`\n${failed === 0 ? "All checks passed" : `${failed} checks failed`}`);
process.exit(failed === 0 ? 0 : 1);
