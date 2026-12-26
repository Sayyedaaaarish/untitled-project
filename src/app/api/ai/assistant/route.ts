import { z } from "zod";
import { and, eq } from "drizzle-orm";
import { aiStreamResponse } from "@/lib/ai-stream";
import { runAssistant } from "@/lib/ai-tasks";
import { db } from "@/lib/db";
import { assistantMessages, assistantThreads } from "@/lib/schema";
import { getSessionUser } from "@/lib/session";
import { allowAi, fail, parseBody } from "@/lib/api";

const schema = z.object({
  threadId: z.string().optional(),
  message: z.string().min(1, "Type your question.").max(4000),
  history: z
    .array(z.object({ role: z.enum(["user", "assistant"]), content: z.string() }))
    .max(20)
    .optional()
    .default([]),
});

export async function POST(request: Request) {
  try {
    const input = await parseBody(request, schema);
    await allowAi("assistant");
    const user = await getSessionUser();

    return aiStreamResponse(async (writer) => {
      writer.stage("context", "Reading your conversation", "running");
      let history: { role: "user" | "assistant"; content: string }[] = input.history;

      // A thread is only read when it belongs to the person asking. A thread
      // id that belongs to somebody else is ignored rather than followed.
      if (user && input.threadId) {
        const [thread] = await db
          .select()
          .from(assistantThreads)
          .where(eq(assistantThreads.id, input.threadId));
        if (thread && thread.userId === user.id) {
          const stored = await db
            .select()
            .from(assistantMessages)
            .where(eq(assistantMessages.threadId, input.threadId))
            .orderBy(assistantMessages.createdAt);
          history = stored.map((m) => ({
            role: m.role as "user" | "assistant",
            content: m.content,
          }));
        }
      }
      writer.stage("context", "Reading your conversation", "done");

      const { answer } = await runAssistant(
        { writer, signal: request.signal },
        { message: input.message, history },
      );

      // A signed-out visitor gets the answer but no saved thread.
      if (!user) return { answer };

      writer.stage("save", "Saving this conversation", "running");
      let threadId = input.threadId;
      if (threadId) {
        const [thread] = await db
          .select()
          .from(assistantThreads)
          .where(eq(assistantThreads.id, threadId));
        if (!thread || thread.userId !== user.id) {
          threadId = undefined;
        }
      }
      if (!threadId) {
        threadId = crypto.randomUUID();
        await db.insert(assistantThreads).values({
          id: threadId,
          userId: user.id,
          title: input.message.slice(0, 60),
        });
      }
      await db.insert(assistantMessages).values([
        {
          id: crypto.randomUUID(),
          threadId,
          role: "user",
          content: input.message,
        },
        {
          id: crypto.randomUUID(),
          threadId,
          role: "assistant",
          content: answer,
        },
      ]);
      await db
        .update(assistantThreads)
        .set({ updatedAt: new Date() })
        .where(and(eq(assistantThreads.id, threadId), eq(assistantThreads.userId, user.id)));
      writer.stage("save", "Saving this conversation", "done");

      return { answer, threadId };
    });
  } catch (error) {
    return fail(error);
  }
}
