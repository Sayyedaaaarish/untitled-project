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
    await db
      .delete(publishedSites)
      .where(and(eq(publishedSites.id, id), eq(publishedSites.userId, user.id)));
    return ok({ deleted: true });
  } catch (error) {
    return fail(error);
  }
}
