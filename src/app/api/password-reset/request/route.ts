import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { emailProviderConfigured, getEmailOutcome, resetOrigin } from "@/lib/email";

export const runtime = "nodejs";

const WINDOW_MS = 10 * 60 * 1000;
const MAX_PER_WINDOW = 5;
const attempts = new Map<string, number[]>();

function tooManyAttempts(key: string): boolean {
  const now = Date.now();
  const recent = (attempts.get(key) ?? []).filter((time) => now - time < WINDOW_MS);
  recent.push(now);
  attempts.set(key, recent);
  return recent.length > MAX_PER_WINDOW;
}

/**
 * Password-reset requests.
 *
 * This wraps better-auth's own endpoint so the UI can tell the truth: when the
 * configured email provider refuses to deliver, the user gets a clear error
 * instead of a "check your inbox" message for an email that was never sent.
 */
export async function POST(request: Request) {
  let email = "";
  try {
    const body = (await request.json()) as { email?: unknown };
    if (typeof body?.email === "string") email = body.email.trim().toLowerCase();
  } catch {
    return NextResponse.json({ message: "Enter the email address on your account." }, { status: 400 });
  }

  if (!email || !email.includes("@")) {
    return NextResponse.json(
      { message: "Enter the email address on your account." },
      { status: 400 },
    );
  }

  if (!emailProviderConfigured()) {
    return NextResponse.json(
      {
        message:
          "Password reset emails are not available right now. Please sign in with your current password or contact support.",
      },
      { status: 503 },
    );
  }

  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  if (tooManyAttempts(`${ip}:${email}`)) {
    return NextResponse.json(
      { message: "Too many reset requests. Please wait a few minutes and try again." },
      { status: 429 },
    );
  }

  // The reset link has to come back to the domain the person is actually
  // using. The configured public URL wins; otherwise the origin the request
  // arrived on is used. A relative target is kept as the fallback so a
  // deployment that does not expose a public host still works.
  const origin = resetOrigin(request.headers);
  const redirectTo = origin ? `${origin}/auth/reset-password` : "/auth/reset-password";

  const startReset = async (target: string) =>
    auth.api.requestPasswordReset({
      body: { email, redirectTo: target },
      headers: request.headers,
    });

  try {
    try {
      await startReset(redirectTo);
    } catch (error) {
      // better-auth refuses a redirect target it does not consider trusted.
      // Falling back to a same-origin relative path keeps the reset working.
      console.warn("[wealthos] absolute reset redirect refused, using a relative one", error);
      await startReset("/auth/reset-password");
    }
  } catch (error) {
    console.error("[wealthos] password reset request failed", error);
    return NextResponse.json(
      {
        message:
          "We could not start the password reset. Please try again in a minute or contact support.",
      },
      { status: 500 },
    );
  }

  const outcome = getEmailOutcome(email);
  if (outcome && !outcome.ok) {
    console.error("[wealthos] reset email not delivered", outcome.error);
    return NextResponse.json(
      {
        message:
          "We could not send the reset email right now. Please try again in a few minutes, or contact support.",
      },
      { status: 502 },
    );
  }

  // Identical response whether or not the address exists, so the form cannot
  // be used to discover which emails have accounts.
  return NextResponse.json({
    message: "If this email exists in our system, check your email for the reset link.",
  });
}
