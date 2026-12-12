import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { publishedSites } from "@/lib/schema";

export async function getPublishedSite(slug: string) {
  const rows = await db
    .select()
    .from(publishedSites)
    .where(eq(publishedSites.slug, slug));
  return rows[0] ?? null;
}
