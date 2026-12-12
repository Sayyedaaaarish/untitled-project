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
    const deleted = await db
      .delete(assistantThreads)
      .where(and(eq(assistantThreads.id, id), eq(assistantThreads.userId, user.id)))
      .returning({ id: assistantThreads.id });
    if (!deleted.length) {
      return ok({ error: "Not found." }, { status: 404 });
    }
    return ok({ deleted: true });
  } catch (error) {
    return fail(error);
  }
}
