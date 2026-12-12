import { z } from "zod";
import { eq, and } from "drizzle-orm";
import { db } from "@/lib/db";
import { publishedSites } from "@/lib/schema";
import { fail, ok, parseBody, requireUser } from "@/lib/api";

const schema = z.object({
  slug: z
    .string()
    .min(3, "Use at least 3 characters.")
    .max(60)
    .regex(/^[a-z0-9-]+$/, "Use lowercase letters, numbers and dashes only."),
  title: z.string().min(1).max(200),
  content: z.record(z.string(), z.unknown()),
});

/** Publishes a landing page to a public URL at /s/<slug>. */
export async function POST(request: Request) {
  try {
    const user = await requireUser();
    const input = await parseBody(request, schema);

    const existing = await db
      .select()
      .from(publishedSites)
      .where(eq(publishedSites.slug, input.slug));
    if (existing.length && existing[0].userId !== user.id) {
      return ok({ error: "That address is already taken. Try another slug." }, { status: 409 });
    }

    if (existing.length) {
      await db
        .update(publishedSites)
        .set({ title: input.title, content: input.content })
        .where(eq(publishedSites.id, existing[0].id));
      return ok({ slug: input.slug, url: `/s/${input.slug}` });
    }

    const row = {
      id: crypto.randomUUID(),
      userId: user.id,
      slug: input.slug,
      title: input.title,
      content: input.content,
      createdAt: new Date(),
    };
    await db.insert(publishedSites).values(row);
    return ok({ slug: input.slug, url: `/s/${input.slug}` }, { status: 201 });
  } catch (error) {
    return fail(error);
  }
}

export async function GET() {
  try {
    const user = await requireUser();
    const rows = await db
      .select()
      .from(publishedSites)
      .where(eq(publishedSites.userId, user.id));
    return ok({ sites: rows });
  } catch (error) {
    return fail(error);
  }
}

export async function DELETE(
  request: Request,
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
