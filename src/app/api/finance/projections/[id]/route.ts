import { and, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { projections } from "@/lib/schema";
import { fail, ok, requireUser } from "@/lib/api";

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const user = await requireUser();
    const { id } = await params;
    const deleted = await db
      .delete(projections)
      .where(and(eq(projections.id, id), eq(projections.userId, user.id)))
      .returning({ id: projections.id });
    if (!deleted.length) {
      return ok({ error: "Not found." }, { status: 404 });
    }
    return ok({ deleted: true });
  } catch (error) {
    return fail(error);
  }
}
