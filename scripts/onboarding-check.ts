import { Pool } from "pg";
import { readFile } from "node:fs/promises";

/**
 * Checks the new onboarding experience against the running dev server.
 *
 *   bun run test:onboarding
 *
 * Covers the welcome gate, saving preferences, skipping, completing the flow
 * and keeping one account's answers away from another. Test accounts are
 * removed when the run finishes.
 */

const BASE = process.env.BETA_TEST_BASE_URL ?? "http://localhost:4000";

let passed = 0;
const failures: string[] = [];

function check(name: string, condition: boolean, detail = "") {
  if (condition) {
    passed += 1;
    console.log(`PASS  ${name}`);
  } else {
    failures.push(`${name}${detail ? ` — ${detail}` : ""}`);
    console.log(`FAIL  ${name}${detail ? ` — ${detail}` : ""}`);
  }
}

async function envValue(name: string): Promise<string> {
  const raw = await readFile(new URL("../.env", import.meta.url), "utf8");
  const line = raw.split("\n").find((entry) => entry.startsWith(`${name}=`));
  if (!line) throw new Error(`${name} is not set.`);
  return line.slice(name.length + 1).trim();
}

const databaseUrl = await envValue("DATABASE_URL");
const pool = new Pool({ connectionString: databaseUrl });

type Session = { cookie: string; email: string };

async function signUp(email: string, password: string): Promise<Session> {
  const res = await fetch(`${BASE}/api/auth/sign-up/email`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password, name: "Onboarding Tester" }),
  });
  if (!res.ok) throw new Error(`sign-up failed for ${email}: ${res.status}`);
  const cookie = res.headers.get("set-cookie");
  if (!cookie) throw new Error(`sign-up returned no session for ${email}`);
  return { cookie: cookie.split(";")[0], email };
}

async function authed(
  session: Session | null,
  path: string,
  init: RequestInit = {},
): Promise<Response> {
  return fetch(`${BASE}${path}`, {
    ...init,
    redirect: "manual",
    headers: {
      ...(init.headers ?? {}),
      ...(session ? { cookie: session.cookie } : {}),
    },
  });
}

async function json(response: Response): Promise<Record<string, unknown>> {
  try {
    return (await response.json()) as Record<string, unknown>;
  } catch {
    return {};
  }
}

async function profileFor(email: string) {
  const result = await pool.query(
    `select goal, stage, focus, monthly_goal, founder_name, founder_focus,
            completed_at, skipped_at, tour_completed_at
       from onboarding_profiles
      where user_id = (select id from "user" where email = $1)`,
    [email],
  );
  return result.rows[0] ?? null;
}

const stamp = Date.now();
const password = "BetaTest-9f3c81aa";
const emailA = `onboard-a-${stamp}@example.com`;
const emailB = `onboard-b-${stamp}@example.com`;

let userA: Session | null = null;
let userB: Session | null = null;

try {
  userA = await signUp(emailA, password);
  userB = await signUp(emailB, password);

  // The welcome flow is the first thing a new account sees.
  const welcome = await authed(userA, "/onboarding");
  check("the onboarding page renders for a signed-in account", welcome.status === 200, `status ${welcome.status}`);

  const gated = await authed(userA, "/dashboard");
  check(
    "a new account is held in the welcome flow",
    gated.status === 307 && (gated.headers.get("location") ?? "").includes("/onboarding"),
    `status ${gated.status} location ${gated.headers.get("location")}`,
  );

  // Preferences are saved as the person moves through the flow.
  const partial = await authed(userA, "/api/onboarding", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ founderName: "Zestful Kitchen", founderFocus: "Cooking, short video" }),
  });
  check("the founder profile is saved", partial.status === 200, `status ${partial.status}`);
  const afterPartial = await profileFor(emailA);
  check("the founder profile reaches the database", afterPartial?.founder_name === "Zestful Kitchen");
  check("the founder focus reaches the database", afterPartial?.founder_focus === "Cooking, short video");

  // Skipping keeps the account out of the welcome flow.
  const skipped = await authed(userA, "/api/onboarding", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ skipped: true }),
  });
  check("skipping is accepted", skipped.status === 200, `status ${skipped.status}`);
  const afterSkip = await profileFor(emailA);
  check("the skip is recorded", Boolean(afterSkip?.skipped_at));
  const afterSkipDashboard = await authed(userA, "/dashboard");
  check(
    "a skipped account reaches the dashboard",
    afterSkipDashboard.status === 200,
    `status ${afterSkipDashboard.status} location ${afterSkipDashboard.headers.get("location")}`,
  );

  // Completing the flow stores the whole picture.
  const completed = await authed(userA, "/api/onboarding", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      founderName: "Zestful Kitchen",
      founderFocus: "Cooking, short video",
      goal: "launch",
      stage: "idea",
      focus: "products",
      monthlyGoal: 50000,
      completed: true,
      tourCompleted: true,
    }),
  });
  check("completing the flow is accepted", completed.status === 200, `status ${completed.status}`);
  const afterComplete = await profileFor(emailA);
  check("the goal is stored", afterComplete?.goal === "launch");
  check("the focus is stored", afterComplete?.focus === "products");
  check("the experience level is stored", afterComplete?.stage === "idea");
  check(
    "the monthly target is stored in paise",
    Number(afterComplete?.monthly_goal) === 50000 * 100,
    `value ${afterComplete?.monthly_goal}`,
  );
  check("the completed time is stored", Boolean(afterComplete?.completed_at));
  check("the walkthrough completion is stored", Boolean(afterComplete?.tour_completed_at));

  // The welcome flow is still reachable later.
  const revisit = await authed(userA, "/onboarding");
  check("onboarding can be revisited later", revisit.status === 200, `status ${revisit.status}`);

  // One account never sees another account's answers.
  const other = await authed(userB, "/api/onboarding", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ founderName: "Second Account", goal: "grow", focus: "money" }),
  });
  check("a second account can save its own answers", other.status === 200, `status ${other.status}`);
  const otherProfile = await profileFor(emailB);
  check("the second account keeps its own answers", otherProfile?.founder_name === "Second Account");
  check("the second account is not overwritten", otherProfile?.goal === "grow");

  const signedOut = await authed(null, "/api/onboarding", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ goal: "earn" }),
  });
  check("signed-out onboarding writes are rejected", signedOut.status === 401, `status ${signedOut.status}`);

  const summary = await json(
    await authed(userA, "/api/auth/get-session"),
  );
  check("the session still works after onboarding", Boolean(summary?.session));
} catch (error) {
  failures.push(`unexpected error — ${error instanceof Error ? error.message : String(error)}`);
  console.error(error);
} finally {
  await pool.query(
    `delete from "user" where email = any($1::text[])`,
    [[emailA, emailB]],
  );
  await pool.end();
}

console.log(`\n${passed} passed, ${failures.length} failed`);
if (failures.length) {
  for (const failure of failures) console.log(`- ${failure}`);
  process.exit(1);
}
