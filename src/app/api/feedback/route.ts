import { z } from "zod";
import { desc, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { feedbackReports } from "@/lib/schema";
import { fail, ok, parseBody, requireUser } from "@/lib/api";
import { getSessionUser } from "@/lib/session";
import { assertRateLimit, rateLimitKey } from "@/lib/rate-limit";

const schema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("feedback"),
    title: z.string().trim().min(3, "Give your feedback a short title.").max(160),
    message: z.string().trim().min(10, "Tell us a little more, at least 10 characters.").max(4000),
    pageUrl: z.string().max(300).optional(),
  }),
  z.object({
    type: z.literal("bug"),
    title: z.string().trim().min(3, "Give the bug a short title.").max(160),
    message: z
      .string()
      .trim()
      .min(10, "Describe what happened in at least 10 characters.")
      .max(4000),
    severity: z.enum(["low", "medium", "high"]).default("medium"),
    pageUrl: z.string().max(300).optional(),
  }),
  z.object({
    type: z.literal("contact"),
    title: z.string().trim().min(3, "Give your message a short subject.").max(160),
    message: z.string().trim().min(10, "Write at least 10 characters.").max(4000),
    email: z.email("Enter an email address we can reply to."),
  }),
]);

/** Creates a beta report: feedback, a bug, or a contact message. */
export async function POST(request: Request) {
  try {
    const input = await parseBody(request, schema);
    const sessionUser = await getSessionUser();

    if (input.type !== "contact" && !sessionUser) {
      return ok({ error: "Sign in to send feedback or report a bug." }, { status: 401 });
    }

    // Contact messages can arrive without a session, so they are throttled by
    // sender to keep the inbox from being flooded.
    assertRateLimit(
      rateLimitKey(request, sessionUser?.id),
      5,
      10 * 60_000,
      "You have sent several messages already. Please wait a few minutes and try again.",
    );

    const row = {
      id: crypto.randomUUID(),
      userId: sessionUser?.id ?? null,
      type: input.type,
      title: input.title,
      message: input.message,
      severity: input.type === "bug" ? input.severity : null,
      pageUrl: input.type === "contact" ? null : (input.pageUrl?.slice(0, 300) ?? null),
      email: input.type === "contact" ? input.email : null,
      status: "new",
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    await db.insert(feedbackReports).values(row);
    return ok({ id: row.id, status: row.status }, { status: 201 });
  } catch (error) {
    return fail(error);
  }
}

/** The signed-in user's own reports, newest first. Never another user's. */
export async function GET() {
  try {
    const user = await requireUser();
    const rows = await db
      .select({
        id: feedbackReports.id,
        type: feedbackReports.type,
        title: feedbackReports.title,
        status: feedbackReports.status,
        createdAt: feedbackReports.createdAt,
      })
      .from(feedbackReports)
      .where(eq(feedbackReports.userId, user.id))
      .orderBy(desc(feedbackReports.createdAt))
      .limit(50);
    return ok({ reports: rows });
  } catch (error) {
    return fail(error);
  }
}
