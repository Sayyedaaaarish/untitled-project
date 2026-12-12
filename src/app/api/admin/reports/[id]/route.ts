import { z } from "zod";
import { and, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { feedbackReports } from "@/lib/schema";
import { fail, ok, parseBody } from "@/lib/api";
import { getAdminUser } from "@/lib/admin";

const schema = z.object({
  status: z.enum(["new", "triaged", "closed"]),
  adminNote: z.string().trim().max(2000).optional(),
});

/** Lets an admin triage a report. Non-admins get the same answer as a missing page. */
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const admin = await getAdminUser();
    if (!admin) {
      return ok({ error: "Not found." }, { status: 404 });
    }
    const { id } = await params;
    const input = await parseBody(request, schema);
    const [updated] = await db
      .update(feedbackReports)
      .set({
        status: input.status,
        adminNote: input.adminNote ?? null,
        updatedAt: new Date(),
      })
      .where(eq(feedbackReports.id, id))
      .returning({ id: feedbackReports.id, status: feedbackReports.status });
    if (!updated) {
      return ok({ error: "That report no longer exists." }, { status: 404 });
    }
    return ok({ report: updated });
  } catch (error) {
    return fail(error);
  }
}
