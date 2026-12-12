import { and, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { publishedSites } from "@/lib/schema";
import { fail, ok, requireUser } from "@/lib/api";

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const user = await requireUser();
    const { id } = await params;
    const deleted = await db
      .delete(publishedSites)
      .where(and(eq(publishedSites.id, id), eq(publishedSites.userId, user.id)))
      .returning({ id: publishedSites.id });
    if (!deleted.length) {
      return ok({ error: "Not found." }, { status: 404 });
    }
    return ok({ deleted: true });
  } catch (error) {
    return fail(error);
  }
}
