import { and, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { assistantMessages, assistantThreads } from "@/lib/schema";
import { fail, ok, requireUser } from "@/lib/api";

export async function GET(request: Request) {
  try {
    const user = await requireUser();
    const threadId = new URL(request.url).searchParams.get("threadId");
    if (!threadId) {
      return ok({ error: "A thread id is required." }, { status: 400 });
    }
    const [thread] = await db
      .select()
      .from(assistantThreads)
      .where(and(eq(assistantThreads.id, threadId), eq(assistantThreads.userId, user.id)));
    if (!thread) {
      return ok({ error: "That conversation was not found." }, { status: 404 });
    }
    const rows = await db
      .select()
      .from(assistantMessages)
      .where(eq(assistantMessages.threadId, threadId))
      .orderBy(assistantMessages.createdAt);
    return ok({ messages: rows });
  } catch (error) {
    return fail(error);
  }
}
