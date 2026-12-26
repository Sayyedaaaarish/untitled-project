import "server-only";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "./session";
import { assertWithinLimit, PlanLimitError } from "./limits";
import { getGuestAiUsage, setGuestAiUsage, GUEST_AI_LIMIT } from "./guest-usage";
import { AiProviderError, aiErrorStatus } from "./ai";
import { assertRateLimit, rateLimitKey, RateLimitError } from "./rate-limit";

export class UnauthorizedError extends Error {}
export class ValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ValidationError";
  }
}

/**
 * Requires a session for actions that touch user data.
 */
export async function requireUser() {
  const user = await getSessionUser();
  if (!user) throw new UnauthorizedError("Sign in to continue.");
  return user;
}

/**
 * Gate for AI generation. Signed-out visitors get a small guest allowance.
 */
export async function allowAi(feature: string, request?: Request): Promise<void> {
  const user = await getSessionUser();
  if (user) {
    assertRateLimit(
      rateLimitKey(request ?? new Request("http://localhost"), user.id),
      30,
      60_000,
      "You are generating a lot at once. Please wait a moment and try again.",
    );
    await assertWithinLimit(user.id, feature);
    return;
  }
  const used = await getGuestAiUsage();
  if (used >= GUEST_AI_LIMIT) {
    throw new PlanLimitError(
      `You have used all ${GUEST_AI_LIMIT} guest AI generations. Sign in to keep creating.`,
    );
  }
  assertRateLimit(
    rateLimitKey(request ?? new Request("http://localhost")),
    10,
    60_000,
    "Too many requests from this device. Please wait a minute and try again.",
  );
  await setGuestAiUsage(used + 1);
}

export function ok<T>(data: T, init?: ResponseInit) {
  return NextResponse.json(data, init);
}

export function fail(error: unknown) {
  if (error instanceof UnauthorizedError) {
    return NextResponse.json({ error: error.message }, { status: 401 });
  }
  if (error instanceof RateLimitError) {
    return NextResponse.json(
      { error: error.message, code: "RATE_LIMITED" },
      { status: 429, headers: { "Retry-After": String(error.retryAfterSeconds) } },
    );
  }
  if (error instanceof PlanLimitError) {
    return NextResponse.json({ error: error.message, code: "PLAN_LIMIT" }, { status: 402 });
  }
  if (error instanceof ValidationError) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
  if (error instanceof AiProviderError) {
    const status = aiErrorStatus(error.code);
    const headers: Record<string, string> = {};
    if (error.retryAfterSeconds) headers["Retry-After"] = String(error.retryAfterSeconds);
    return NextResponse.json(
      { error: error.userMessage, code: error.code },
      { status, headers },
    );
  }
  if (error instanceof z.ZodError) {
    const message = error.issues[0]?.message ?? "That input is not valid.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
  console.error("wealthos api error", error);
  const message = error instanceof Error ? error.message : "Something went wrong.";
  return NextResponse.json({ error: message }, { status: 500 });
}

/**
 * Blocks cross-site state changes.
 *
 * Session cookies are sent on every request, so a page on another origin
 * could otherwise trigger a write on a signed-in user's behalf. The browser
 * sends the originating page in `Origin`, and it has to match the host the
 * request was aimed at.
 */
export function assertSameOrigin(request: Request): void {
  const origin = request.headers.get("origin");
  // Same-origin form posts and server-to-server calls may omit the header.
  if (!origin) return;
  let originHost: string;
  try {
    originHost = new URL(origin).host;
  } catch {
    throw new ValidationError("That request came from an unknown origin.");
  }
  const forwardedHost = request.headers.get("x-forwarded-host");
  const requestHost = forwardedHost?.split(",")[0]?.trim() || request.headers.get("host");
  if (!requestHost) return;
  if (originHost !== requestHost) {
    throw new ValidationError("That request came from an unknown origin.");
  }
}

export async function parseBody<T extends z.ZodTypeAny>(
  request: Request,
  schema: T,
): Promise<z.infer<T>> {
  assertSameOrigin(request);
  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    throw new ValidationError("Send a valid JSON body.");
  }
  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    throw new ValidationError(parsed.error.issues[0]?.message ?? "That input is not valid.");
  }
  return parsed.data;
}
