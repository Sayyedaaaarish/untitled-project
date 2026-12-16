import { NextResponse } from "next/server";
import { getAdminUser } from "@/lib/admin";
import { authEmail, emailFromAddress, emailProviderLabel, sendEmail } from "@/lib/email";

export const runtime = "nodejs";

/**
 * Admin-only: sends a real test email through the configured provider so the
 * delivery setup can be verified on a live deployment.
 */
export async function POST(request: Request) {
  const admin = await getAdminUser();
  if (!admin) return NextResponse.json({ message: "Not found" }, { status: 404 });

  let to = admin.email ?? "";
  try {
    const body = (await request.json()) as { to?: unknown };
    if (typeof body?.to === "string" && body.to.includes("@")) to = body.to.trim();
  } catch {
    // fall back to the admin's own address
  }

  const url = `${process.env.BETTER_AUTH_URL ?? ""}/auth/sign-in`;
  const { html, text } = authEmail({
    heading: "WEALTHOS email delivery works",
    sentence:
      "This is a test message from your WEALTHOS deployment. Password reset links will be delivered the same way.",
    url,
    action: "Sign in",
  });

  const result = await sendEmail({
    to,
    subject: "WEALTHOS test email",
    html,
    text,
  });

  return NextResponse.json(
    {
      ok: result.ok,
      provider: emailProviderLabel(),
      from: emailFromAddress(),
      to,
      error: result.error,
    },
    { status: result.ok ? 200 : 502 },
  );
}
