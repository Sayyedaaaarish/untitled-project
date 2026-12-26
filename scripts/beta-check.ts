import { Pool } from "pg";
import { readFile } from "node:fs/promises";

/**
 * End-to-end check of the private beta flows against the running dev server.
 *
 *   bun run test:beta
 *
 * Covers the public pages, session gating, per-user isolation, onboarding,
 * feedback and bug reporting, the admin area's access rules, authentication
 * and password recovery. Test accounts are removed when the run finishes.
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

type Session = { cookie: string };

async function signUp(email: string, password: string): Promise<Session> {
  const res = await fetch(`${BASE}/api/auth/sign-up/email`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password, name: "Beta Tester" }),
  });
  if (!res.ok) throw new Error(`sign-up failed for ${email}: ${res.status}`);
  const cookie = res.headers.get("set-cookie");
  if (!cookie) throw new Error(`sign-up returned no session for ${email}`);
  return { cookie: cookie.split(";")[0] };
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

const stamp = Date.now();
const password = "BetaTest-9f3c81aa";
const userAEmail = `beta-a-${stamp}@example.com`;
const userBEmail = `beta-b-${stamp}@example.com`;

let userA: Session | null = null;
let userB: Session | null = null;

try {
  // Public pages
  for (const path of ["/", "/pricing", "/privacy", "/terms", "/contact"]) {
    const res = await fetch(`${BASE}${path}`, { redirect: "manual" });
    check(`public page ${path} is reachable`, res.status === 200, `status ${res.status}`);
  }

  // Session gating
  const signedOutPage = await authed(null, "/dashboard");
  check(
    "signed-out /dashboard redirects to sign in",
    signedOutPage.status === 307 && (signedOutPage.headers.get("location") ?? "").includes("/auth/sign-in"),
    `status ${signedOutPage.status}`,
  );
  const signedOutApi = await authed(null, "/api/projects");
  check("signed-out API request is rejected", signedOutApi.status === 401, `status ${signedOutApi.status}`);

  // Two beta accounts
  userA = await signUp(userAEmail, password);
  userB = await signUp(userBEmail, password);

  const sessionA = await json(await authed(userA, "/api/auth/get-session"));
  const sessionB = await json(await authed(userB, "/api/auth/get-session"));
  check("account A has a session", Boolean(sessionA?.session));
  check("account B has a session", Boolean(sessionB?.session));
  check(
    "new accounts are not admins",
    (sessionA?.user as { role?: string } | undefined)?.role !== "admin",
  );

  // Onboarding gate
  const beforeOnboarding = await authed(userA, "/dashboard");
  check(
    "new accounts are sent to onboarding",
    beforeOnboarding.status === 307 && (beforeOnboarding.headers.get("location") ?? "").includes("/onboarding"),
    `status ${beforeOnboarding.status} location ${beforeOnboarding.headers.get("location")}`,
  );
  const onboarding = await authed(userA, "/api/onboarding", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ goal: "earn", stage: "idea", focus: "ideas", monthlyGoal: 25000 }),
  });
  check("onboarding answers are saved", onboarding.status === 200, `status ${onboarding.status}`);
  const afterOnboarding = await authed(userA, "/dashboard");
  check("onboarded accounts reach the dashboard", afterOnboarding.status === 200, `status ${afterOnboarding.status}`);

  await authed(userB, "/api/onboarding", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ goal: "grow", stage: "early", focus: "money", monthlyGoal: 0 }),
  });

  // Per-user isolation
  const created = await json(
    await authed(userA, "/api/projects", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kind: "idea",
        title: "Isolation probe",
        summary: "belongs to account A",
        content: { marker: "account-a-only" },
      }),
    }),
  );
  const projectId = (created?.project as { id?: string } | undefined)?.id;
  check("account A can save a project", typeof projectId === "string");

  const listB = await json(await authed(userB, "/api/projects"));
  const projectsB = (listB?.projects ?? []) as { id: string }[];
  check(
    "account B cannot list account A's projects",
    !projectsB.some((project) => project.id === projectId),
  );
  const readB = await authed(userB, `/api/projects/${projectId}`);
  check("account B cannot read account A's project", readB.status === 404, `status ${readB.status}`);
  const patchB = await authed(userB, `/api/projects/${projectId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ title: "hijacked" }),
  });
  check("account B cannot edit account A's project", patchB.status === 404, `status ${patchB.status}`);
  const deleteB = await authed(userB, `/api/projects/${projectId}`, { method: "DELETE" });
  check("account B cannot delete account A's project", deleteB.status === 404, `status ${deleteB.status}`);
  const listA = await json(await authed(userA, "/api/projects"));
  check(
    "account A still owns its project",
    ((listA?.projects ?? []) as { id: string }[]).some((project) => project.id === projectId),
  );

  // Feedback and bug reports
  const bugReport = await json(
    await authed(userA, "/api/feedback", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: "bug",
        title: "Dashboard total mismatch",
        message: "The dashboard total does not match the transactions I entered.",
        severity: "medium",
        pageUrl: "/dashboard",
      }),
    }),
  );
  const reportId = bugReport?.id as string | undefined;
  check("a bug report is accepted", typeof reportId === "string");
  const myReports = await json(await authed(userA, "/api/feedback"));
  check(
    "the reporter can list their own report",
    ((myReports?.reports ?? []) as { id: string }[]).some((report) => report.id === reportId),
  );
  const otherReports = await json(await authed(userB, "/api/feedback"));
  check(
    "another user cannot see the report",
    !((otherReports?.reports ?? []) as { id: string }[]).some((report) => report.id === reportId),
  );

  // Admin access rules for a normal user
  const adminPage = await authed(userB, "/admin");
  check("a normal user gets no admin page", adminPage.status === 404, `status ${adminPage.status}`);
  const adminApi = await authed(userB, `/api/admin/reports/${reportId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ status: "closed" }),
  });
  check("a normal user cannot triage reports", adminApi.status === 404, `status ${adminApi.status}`);

  // Promote account A and check the admin area
  await pool.query(`update "user" set role = 'admin' where email = $1`, [userAEmail]);
  const adminSession = await json(await authed(userA, "/api/auth/get-session"));
  const adminHtml = await authed(userA, "/admin");
  const adminText = await adminHtml.text();
  check("an admin session carries the admin role", (adminSession?.user as { role?: string } | undefined)?.role === "admin");
  check("an admin can open the review page", adminHtml.status === 200, `status ${adminHtml.status}`);
  check("the admin review lists the submitted report", adminText.includes("Dashboard total mismatch"));
  check("the admin review hides the reporter's email", !adminText.includes(userAEmail));
  const triage = await authed(userA, `/api/admin/reports/${reportId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ status: "triaged", adminNote: "Looking into it." }),
  });
  check("an admin can triage a report", triage.status === 200, `status ${triage.status}`);
  await pool.query(`update "user" set role = 'user' where email = $1`, [userAEmail]);

  // Anonymous contact message
  const contact = await json(
    await authed(null, "/api/feedback", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: "contact",
        title: "Beta question",
        message: "How do I publish a landing page to my own domain?",
        email: "visitor@example.com",
      }),
    }),
  );
  check("a visitor can send a contact message", typeof (contact?.id as string) === "string");

  // Paid plans stay closed during the beta
  const pricingText = await (await fetch(`${BASE}/pricing`)).text();
  check(
    "the pricing page says paid plans are not available yet",
    /not available yet|coming soon/i.test(pricingText),
  );
  check(
    "the pricing page marks the paid plans as coming soon",
    /coming soon/i.test(pricingText),
  );
  check(
    "the pricing page shows no developer test-checkout instructions",
    !/simulated checkout|open simulated|TEST checkout/i.test(pricingText),
  );
  const liveCheckout = await authed(userA, "/api/payments/checkout", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ purchaseId: "any" }),
  });
  check("real checkout is refused during the beta", liveCheckout.status === 503, `status ${liveCheckout.status}`);
  const purchasesAttempt = await authed(userA, "/api/payments/purchases", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ productId: "wealthos-pro-monthly" }),
  });
  check(
    "a paid plan cannot be started during the beta",
    purchasesAttempt.status === 503,
    `status ${purchasesAttempt.status}`,
  );
  const simulateAttempt = await authed(userA, "/api/payments/simulate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ productId: "wealthos-pro-monthly" }),
  });
  check(
    "an ordinary user cannot reach the developer test checkout",
    simulateAttempt.status === 404 || simulateAttempt.status === 503,
    `status ${simulateAttempt.status}`,
  );

  // Sign out
  const signOut = await authed(userA, "/api/auth/sign-out", {
    method: "POST",
    headers: { "Content-Type": "application/json", Origin: BASE },
    body: "{}",
  });
  check("sign out succeeds", signOut.status === 200 || signOut.status === 204, `status ${signOut.status}`);
  const afterSignOut = await authed(userA, "/api/projects");
  check("the session is dead after signing out", afterSignOut.status === 401, `status ${afterSignOut.status}`);

  // Password recovery
  const recoveryEmail = `beta-recovery-${stamp}@example.com`;
  const recovery = await signUp(recoveryEmail, password);
  const requestReset = await authed(null, "/api/auth/request-password-reset", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: recoveryEmail, redirectTo: "/auth/reset-password" }),
  });
  check("a password reset is accepted", requestReset.status === 200, `status ${requestReset.status}`);

  const tokenRows = await pool.query<{ identifier: string }>(
    `select v.identifier from verification v
     join "user" u on u.id = v.value
     where v.identifier like 'reset-password:%' and u.email = $1
     order by v.created_at desc limit 1`,
    [recoveryEmail],
  );
  let resetToken: string | null = null;
  for (const row of tokenRows.rows) {
    const token = row.identifier.replace("reset-password:", "");
    if (token) {
      resetToken = token;
      break;
    }
  }
  check("a reset token was created", Boolean(resetToken));

  if (resetToken) {
    const linkTarget = await authed(
      null,
      `/api/auth/reset-password/${resetToken}?callbackURL=${encodeURIComponent("/auth/reset-password")}`,
    );
    check(
      "the emailed reset link lands on the reset page",
      (linkTarget.status === 302 || linkTarget.status === 307) &&
        (linkTarget.headers.get("location") ?? "").includes("/auth/reset-password?token="),
      `status ${linkTarget.status} location ${linkTarget.headers.get("location")}`,
    );
    const newPassword = "BetaReset-4c7d21fe";
    const reset = await authed(null, "/api/auth/reset-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ newPassword, token: resetToken }),
    });
    check("the password is reset", reset.status === 200, `status ${reset.status}`);
    const oldSignIn = await authed(null, "/api/auth/sign-in/email", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: recoveryEmail, password }),
    });
    check("the old password no longer works", oldSignIn.status >= 400, `status ${oldSignIn.status}`);
    const newSignIn = await authed(null, "/api/auth/sign-in/email", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: recoveryEmail, password: newPassword }),
    });
    check("the new password works", newSignIn.status === 200, `status ${newSignIn.status}`);
    const afterReset = await authed(recovery, "/api/projects");
    check("existing sessions are revoked after a reset", afterReset.status === 401, `status ${afterReset.status}`);
  }

  // Unknown email must not reveal whether an account exists
  const unknown = await authed(null, "/api/auth/request-password-reset", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: `nobody-${stamp}@example.com` }),
  });
  const unknownBody = await unknown.text();
  const knownResponse = await authed(null, "/api/auth/request-password-reset", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: userBEmail }),
  });
  const knownBody = await knownResponse.text();
  check(
    "password reset does not reveal unknown accounts",
    unknown.status === 200 && knownResponse.status === 200 && unknownBody === knownBody,
    `unknown: ${unknown.status} ${unknownBody} | known: ${knownResponse.status} ${knownBody}`,
  );
} finally {
  // Remove the test accounts and everything that hangs off them.
  await pool.query(
    `delete from feedback_reports where user_id in (select id from "user" where email = any($1::text[])) or email = 'visitor@example.com'`,
    [[userAEmail, userBEmail]],
  );
  await pool.query(`delete from "user" where email = any($1::text[])`, [[userAEmail, userBEmail]]);
  await pool.query(`delete from "user" where email like 'beta-recovery-%@example.com'`);
  await pool.end();
}

console.log("");
console.log(`${passed} checks passed, ${failures.length} failed.`);
if (failures.length) {
  for (const failure of failures) console.log(`  - ${failure}`);
  process.exit(1);
}
