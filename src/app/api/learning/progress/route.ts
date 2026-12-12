import { z } from "zod";
import { and, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { lessonProgress } from "@/lib/schema";
import { fail, ok, parseBody, requireUser } from "@/lib/api";

const schema = z.object({
  lessonSlug: z.string().min(1).max(120),
  completed: z.boolean().default(true),
});

export async function GET() {
  try {
    const user = await requireUser();
    const rows = await db
      .select()
      .from(lessonProgress)
      .where(eq(lessonProgress.userId, user.id));
    return ok({ progress: rows });
  } catch (error) {
    return fail(error);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    const input = await parseBody(request, schema);
    const [existing] = await db
      .select()
      .from(lessonProgress)
      .where(
        and(
          eq(lessonProgress.userId, user.id),
          eq(lessonProgress.lessonSlug, input.lessonSlug),
        ),
      );
    if (existing) {
      await db
        .update(lessonProgress)
        .set({ completed: input.completed, updatedAt: new Date() })
        .where(and(eq(lessonProgress.id, existing.id), eq(lessonProgress.userId, user.id)));
      return ok({ progress: { ...existing, completed: input.completed } });
    }
    const row = {
      id: crypto.randomUUID(),
      userId: user.id,
      lessonSlug: input.lessonSlug,
      completed: input.completed,
      updatedAt: new Date(),
    };
    await db.insert(lessonProgress).values(row);
    return ok({ progress: row }, { status: 201 });
  } catch (error) {
    return fail(error);
  }
}
