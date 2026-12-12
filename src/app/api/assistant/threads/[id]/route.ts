import { and, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { assistantThreads } from "@/lib/schema";
import { fail, ok, requireUser } from "@/lib/api";

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const user = await requireUser();
    const { id } = await params;
    await db
      .delete(assistantThreads)
      .where(and(eq(assistantThreads.id, id), eq(assistantThreads.userId, user.id)));
    return ok({ deleted: true });
  } catch (error) {
    return fail(error);
  }
}
