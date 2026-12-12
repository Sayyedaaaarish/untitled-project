import { z } from "zod";
import { and, desc, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { projects } from "@/lib/schema";
import { fail, ok, parseBody, requireUser } from "@/lib/api";

const createSchema = z.object({
  kind: z.enum(["idea", "plan", "product", "website", "marketing"]),
  title: z.string().min(1, "Give this a title.").max(200),
  summary: z.string().max(500).optional().default(""),
  content: z.record(z.string(), z.unknown()).default({}),
});

export async function GET(request: Request) {
  try {
    const user = await requireUser();
    const kind = new URL(request.url).searchParams.get("kind");
    const rows = await db
      .select()
      .from(projects)
      .where(
        kind
          ? and(eq(projects.userId, user.id), eq(projects.kind, kind))
          : eq(projects.userId, user.id),
      )
      .orderBy(desc(projects.updatedAt));
    return ok({ projects: rows });
  } catch (error) {
    return fail(error);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    const input = await parseBody(request, createSchema);
    const row = {
      id: crypto.randomUUID(),
      userId: user.id,
      kind: input.kind,
      title: input.title,
      summary: input.summary,
      content: input.content,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    await db.insert(projects).values(row);
    return ok({ project: row }, { status: 201 });
  } catch (error) {
    return fail(error);
  }
}
