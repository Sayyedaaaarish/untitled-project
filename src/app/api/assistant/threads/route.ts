import { z } from "zod";
import { and, desc, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { assistantThreads } from "@/lib/schema";
import { fail, ok, requireUser } from "@/lib/api";

export async function GET() {
  try {
    const user = await requireUser();
    const rows = await db
      .select()
      .from(assistantThreads)
      .where(eq(assistantThreads.userId, user.id))
      .orderBy(desc(assistantThreads.updatedAt));
    return ok({ threads: rows });
  } catch (error) {
    return fail(error);
  }
}
