import "server-only";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "./session";
import { assertWithinLimit, PlanLimitError } from "./limits";
import { getGuestAiUsage, setGuestAiUsage, GUEST_AI_LIMIT } from "./guest-usage";
import { AiProviderError } from "./ai";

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
export async function allowAi(feature: string): Promise<void> {
  const user = await getSessionUser();
  if (user) {
    await assertWithinLimit(user.id, feature);
    return;
  }
  const used = await getGuestAiUsage();
  if (used >= GUEST_AI_LIMIT) {
    throw new PlanLimitError(
      `You have used all ${GUEST_AI_LIMIT} guest AI generations. Sign in to keep creating.`,
    );
  }
  await setGuestAiUsage(used + 1);
}

export function ok<T>(data: T, init?: ResponseInit) {
  return NextResponse.json(data, init);
}

export function fail(error: unknown) {
  if (error instanceof UnauthorizedError) {
    return NextResponse.json({ error: error.message }, { status: 401 });
  }
  if (error instanceof PlanLimitError) {
    return NextResponse.json({ error: error.message, code: "PLAN_LIMIT" }, { status: 402 });
  }
  if (error instanceof ValidationError) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
  if (error instanceof AiProviderError) {
    return NextResponse.json({ error: error.message, code: "AI_UNAVAILABLE" }, { status: 503 });
  }
  if (error instanceof z.ZodError) {
    const message = error.issues[0]?.message ?? "That input is not valid.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
  console.error("wealthos api error", error);
  const message = error instanceof Error ? error.message : "Something went wrong.";
  return NextResponse.json({ error: message }, { status: 500 });
}

export async function parseBody<T extends z.ZodTypeAny>(
  request: Request,
  schema: T,
): Promise<z.infer<T>> {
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
