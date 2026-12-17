import { z } from "zod";
import { and, eq } from "drizzle-orm";
import { generateText } from "@/lib/ai";
import { aiStreamResponse } from "@/lib/ai-stream";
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

const SYSTEM = `You are the WEALTHOS business assistant. You help ordinary people turn skills and ideas into real online businesses.
Give concrete, prioritised advice with numbers, steps and trade-offs. Ask at most one clarifying question when the request is too vague to answer usefully. Never invent market data, revenue figures or success stories; when you do not know a number, say what the user should measure instead. Keep answers under 400 words unless the user asks for a full plan.`;

export async function POST(request: Request) {
  try {
    const input = await parseBody(request, schema);
    await allowAi("assistant");
    const user = await getSessionUser();

    return aiStreamResponse(async (writer) => {
      writer.stage("context", "Reading your conversation", "running");
      let history: { role: "user" | "assistant"; content: string }[] = input.history;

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

      writer.stage("answer", "Thinking through your question", "running");
      const answer = await generateText({
        system: SYSTEM,
        prompt: history.length
          ? `${history.map((m) => `${m.role === "user" ? "User" : "Assistant"}: ${m.content}`).join("\n\n")}\n\nUser: ${input.message}`
          : input.message,
        temperature: 0.6,
      });
      writer.stage("answer", "Thinking through your question", "done");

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
