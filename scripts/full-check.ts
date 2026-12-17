/**
 * Full functional sweep of WEALTHOS.
 *
 * Creates a throwaway account, then exercises every public route, every
 * signed-in route, all eight tools, the finance ledger, saved projects,
 * lesson progress, published sites, the auth flows and the account cleanup.
 *
 * Run with: bun run test:full
 * Set SKIP_AI=1 to leave the (slow) model calls out.
 */
import { Pool } from "pg";
import { readFile } from "node:fs/promises";

const BASE = process.env.BETA_TEST_BASE_URL ?? "http://localhost:4000";
const SKIP_AI = process.env.SKIP_AI === "1";

let passed = 0;
let failed = 0;
const failures: string[] = [];

function check(name: string, ok: boolean, detail = "") {
  if (ok) {
    passed += 1;
    console.log(`PASS  ${name}`);
  } else {
    failed += 1;
    failures.push(`${name}${detail ? ` — ${detail}` : ""}`);
    console.log(`FAIL  ${name}${detail ? ` — ${detail}` : ""}`);
  }
}

async function envValue(name: string) {
  const raw = await readFile(new URL("../.env", import.meta.url), "utf8");
  const line = raw.split("\n").find((entry) => entry.startsWith(`${name}=`));
  if (!line) throw new Error(`${name} is not set.`);
  return line.slice(name.length + 1).trim();
}

const email = `full-${Date.now()}@example.com`;
const password = "Str0ngPass!234";
let cookie = "";

async function get(path: string, withCookie = true) {
  const res = await fetch(`${BASE}${path}`, {
    headers: withCookie && cookie ? { cookie } : {},
    redirect: "manual",
  });
  return { status: res.status, body: await res.text(), res };
}

async function post(path: string, body: unknown, withCookie = true) {
  const res = await fetch(`${BASE}${path}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Origin: BASE,
      ...(withCookie && cookie ? { cookie } : {}),
    },
    body: JSON.stringify(body),
    redirect: "manual",
  });
  return { status: res.status, body: await res.text(), res };
}

/** Reads a newline-delimited JSON stream and reports what came back. */
async function streamAi(path: string, body: unknown, timeoutMs = 240_000) {
  const res = await fetch(`${BASE}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", cookie },
    body: JSON.stringify(body),
  });

  if (!res.body) return { ok: false, events: [], error: "no stream body" };

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  const events: { type: string; [key: string]: unknown }[] = [];
  let buffer = "";
  let error: string | undefined;
  const deadline = Date.now() + timeoutMs;

  try {
    while (Date.now() < deadline) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() ?? "";
      for (const line of lines) {
        if (!line.trim()) continue;
        try {
          events.push(JSON.parse(line));
        } catch {
          /* ignore a partial line */
        }
      }
      const failure = events.find((event) => event.type === "error");
      if (failure) {
        error = String(failure.message);
        await reader.cancel();
        return { ok: false, events, error };
      }
      if (events.some((event) => event.type === "result")) {
        await reader.cancel();
        return { ok: true, events, error: undefined };
      }
    }
  } finally {
    try {
      await reader.cancel();
    } catch {
      /* already closed */
    }
  }

  return { ok: false, events, error: error ?? "timed out with no result" };
}

// ---------------------------------------------------------------- public pages
console.log("\n— public pages —");
for (const path of [
  "/",
  "/pricing",
  "/contact",
  "/privacy",
  "/terms",
  "/auth/sign-in",
  "/auth/sign-up",
  "/auth/forgot-password",
]) {
  const res = await get(path, false);
  check(`GET ${path}`, res.status === 200, `status ${res.status}`);
}

// ------------------------------------------------------------------- sign up
console.log("\n— sign up —");
const signUp = await fetch(`${BASE}/api/auth/sign-up/email`, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ email, password, name: "Full Tester" }),
});
check("sign up succeeds", signUp.ok, `status ${signUp.status}`);
const setCookie = signUp.headers.get("set-cookie") ?? "";
cookie = setCookie.split(";")[0] ?? "";
check("sign up returns a session cookie", cookie.length > 0);

const session = await get("/api/auth/get-session");
check("session is live after sign up", session.status === 200 && session.body.includes(email));

// ------------------------------------------------------- signed-in navigation
console.log("\n— signed-in pages —");
const beforeOnboarding = await get("/dashboard");
check(
  "a fresh account is sent to onboarding",
  beforeOnboarding.status === 307 &&
    (beforeOnboarding.res.headers.get("location") ?? "").includes("/onboarding"),
  `status ${beforeOnboarding.status}`,
);

const onboarding = await post("/api/onboarding", {
  goal: "earn",
  stage: "idea",
  focus: "ideas",
  monthlyGoal: 500000,
  founderName: "Full Tester",
  founderFocus: "Teaching people to grow herbs on a balcony.",
  completed: true,
});
check("onboarding answers are saved", onboarding.status === 200, `status ${onboarding.status}`);

for (const path of [
  "/dashboard",
  "/onboarding",
  "/ideas",
  "/builder",
  "/products",
  "/websites",
  "/marketing",
  "/learning",
  "/assistant",
  "/projects",
  "/settings/account",
]) {
  const res = await get(path);
  const okStatus = res.status === 200;
  check(`GET ${path}`, okStatus, `status ${res.status}`);
}
const adminArea = await get("/admin");
check(
  "the admin area stays hidden from normal accounts",
  adminArea.status === 404,
  `status ${adminArea.status}`,
);

// ------------------------------------------------------------- auth guards
console.log("\n— auth guards —");
const guarded = await get("/api/projects", false);
check("projects API rejects signed-out callers", guarded.status === 401, `status ${guarded.status}`);
const finance = await get("/api/finance", false);
check("finance API rejects signed-out callers", finance.status === 401, `status ${finance.status}`);

// ------------------------------------------------------------------ the tools
if (!SKIP_AI) {
  console.log("\n— the eight tools —");
  const tools: { name: string; path: string; body: unknown }[] = [
    {
      name: "1. AI Business Idea Generator",
      path: "/api/ai/ideas",
      body: { skills: "Writing and teaching", interests: "education", budget: "low", time: "10 hours a week" },
    },
    {
      name: "2. AI Business Builder",
      path: "/api/ai/builder",
      body: { idea: "A newsletter that teaches people how to grow herbs on a balcony." },
    },
    {
      name: "3. Digital Product Studio",
      path: "/api/ai/products",
      body: { topic: "Balcony gardening for beginners", productType: "ebook" },
    },
    {
      name: "4. Website Builder",
      path: "/api/ai/websites",
      body: { business: "A balcony gardening course for apartment dwellers in Indian cities." },
    },
    {
      name: "5. Marketing Studio",
      path: "/api/ai/marketing",
      body: { business: "A balcony gardening course for apartment dwellers.", focus: "Instagram and email" },
    },
    {
      name: "8. AI Business Assistant",
      path: "/api/ai/assistant",
      body: { message: "How should I price a first balcony gardening workshop?" },
    },
  ];

  for (const tool of tools) {
    const started = Date.now();
    const result = await streamAi(tool.path, tool.body);
    const seconds = Math.round((Date.now() - started) / 1000);
    check(
      `${tool.name} returns a result`,
      result.ok,
      result.error ?? `no result after ${seconds}s`,
    );
  }
} else {
  console.log("\n— the eight tools — (skipped: SKIP_AI=1)");
}

// ------------------------------------------------------------ 6. wealth dashboard
console.log("\n— 6. Wealth Dashboard —");
const now = new Date();
const monthKey = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, "0")}`;
const today = `${monthKey}-12`;
const revenue = await post("/api/finance", {
  type: "revenue",
  category: "Course sales",
  amount: 120000,
  note: "Test sale",
  occurredOn: today,
});
check("records revenue", revenue.status === 200 || revenue.status === 201, `status ${revenue.status}`);
const expense = await post("/api/finance", {
  type: "expense",
  category: "Ads",
  amount: 25000,
  occurredOn: today,
});
check("records an expense", expense.status === 200 || expense.status === 201, `status ${expense.status}`);
const target = await post("/api/finance/targets", {
  month: monthKey,
  revenueTarget: 500000,
  profitTarget: 300000,
});
check("sets a monthly target", target.status === 200 || target.status === 201, `status ${target.status}`);

const ledger = await get("/api/finance");
let ledgerJson: { actual?: { revenue: number; expenses: number; profit: number; count: number } } = {};
try {
  ledgerJson = JSON.parse(ledger.body);
} catch {
  /* handled by the check below */
}
check("ledger totals are correct", ledgerJson.actual?.revenue === 120000, `revenue ${ledgerJson.actual?.revenue}`);
check("expenses are totalled", ledgerJson.actual?.expenses === 25000, `expenses ${ledgerJson.actual?.expenses}`);
check("profit is revenue minus expenses", ledgerJson.actual?.profit === 95000, `profit ${ledgerJson.actual?.profit}`);
check("both entries are counted", ledgerJson.actual?.count === 2, `count ${ledgerJson.actual?.count}`);

const insights = await get("/api/finance/insights");
check("insights endpoint answers", insights.status === 200, `status ${insights.status}`);

// ------------------------------------------------------------- saved projects
console.log("\n— saved projects —");
const saved = await post("/api/projects", {
  kind: "idea",
  title: "Balcony gardening course",
  summary: "A test project",
  content: { idea: "Balcony gardening" },
});
check("saves a project", saved.status === 200 || saved.status === 201, `status ${saved.status}`);
const list = await get("/api/projects");
check("lists saved projects", list.status === 200 && list.body.includes("Balcony gardening course"));

// ------------------------------------------------------------ lesson progress
console.log("\n— 7. Learning Center —");
const progress = await post("/api/learning/progress", { lessonSlug: "test-lesson", completed: true });
check("saves lesson progress", progress.status === 200 || progress.status === 201, `status ${progress.status}`);
const progressList = await get("/api/learning/progress");
check("lesson progress persists", progressList.body.includes("test-lesson"));

// ------------------------------------------------------------ published sites
console.log("\n— website publishing —");
const slug = `full-${Date.now()}`;
const landingPage = {
  pageTitle: "Balcony gardening course",
  metaDescription: "Grow herbs on a balcony in any apartment.",
  hero: {
    headline: "Grow herbs on your balcony",
    subheadline: "A short course for apartment dwellers.",
    cta: "Join the course",
    socialProofNote: "Loved by 400 balcony growers.",
  },
  sections: [{ heading: "What you learn", body: "Everything you need.", bullets: ["Soil", "Water"] }],
  faq: [{ question: "Is it for apartments?", answer: "Yes." }],
  footer: "© Full Tester",
  colorMood: "calm",
};
const publish = await post("/api/websites/publish", {
  slug,
  title: "Balcony gardening course",
  content: { page: landingPage },
});
check("publishes a landing page", publish.status === 200 || publish.status === 201, `status ${publish.status}`);
const published = await get(`/s/${slug}`, false);
check("published page is public", published.status === 200, `status ${published.status}`);
check("published page shows the headline", published.body.includes("Grow herbs on your balcony"));
const noPage = await post("/api/websites/publish", {
  slug: `full-empty-${Date.now()}`,
  title: "Nothing to publish",
  content: { headline: "No page here" },
});
check(
  "publishing without a landing page is refused",
  noPage.status === 400 && noPage.body.includes("nothing to publish"),
  `status ${noPage.status}`,
);
const badSlug = await post("/api/websites/publish", {
  slug: "Not A Slug",
  title: "Bad",
  content: { page: landingPage },
});
check("invalid slug is rejected with a message", badSlug.status === 400 && badSlug.body.includes("lowercase"));

// ------------------------------------------------------------- usage and plan
console.log("\n— plan and usage —");
const usage = await get("/api/usage");
check("usage endpoint answers", usage.status === 200 && usage.body.includes("plan"), `status ${usage.status}`);

// ------------------------------------------------------------------ auth flows
console.log("\n— logout, forgot password, sign in —");
const forgot = await post("/api/auth/request-password-reset", {
  email: "nobody-at-all@example.com",
  redirectTo: "/auth/reset-password",
});
check(
  "forgot password does not reveal unknown accounts",
  forgot.status === 200 && !forgot.body.toLowerCase().includes("not found"),
  `status ${forgot.status}`,
);

const signOut = await fetch(`${BASE}/api/auth/sign-out`, {
  method: "POST",
  headers: { "Content-Type": "application/json", Origin: BASE, cookie },
  body: "{}",
});
check("sign out succeeds", signOut.ok, `status ${signOut.status}`);

const deadSession = await get("/api/auth/get-session");
check("session is dead after sign out", deadSession.body.trim() === "null" || deadSession.body.trim() === "{}");

const signIn = await fetch(`${BASE}/api/auth/sign-in/email`, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ email, password }),
});
check("sign in succeeds with the right password", signIn.ok, `status ${signIn.status}`);
cookie = (signIn.headers.get("set-cookie") ?? "").split(";")[0] ?? "";

const wrongPassword = await fetch(`${BASE}/api/auth/sign-in/email`, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ email, password: "WrongPassword!1" }),
});
check("sign in fails with the wrong password", !wrongPassword.ok, `status ${wrongPassword.status}`);

// --------------------------------------------------------------------- cleanup
console.log("\n— cleanup —");
try {
  const pool = new Pool({ connectionString: await envValue("DATABASE_URL"), ssl: { rejectUnauthorized: false } });
  await pool.query('DELETE FROM "user" WHERE email = $1', [email]);
  await pool.end();
  check("test account removed", true);
} catch (error) {
  check("test account removed", false, String(error));
}

console.log(`\n${passed} checks passed, ${failed} failed.`);
if (failures.length) {
  console.log("\nFailures:");
  for (const failure of failures) console.log(` - ${failure}`);
}
process.exit(failed ? 1 : 0);
