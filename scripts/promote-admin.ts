import { eq } from "drizzle-orm";
import { Pool } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import { readFileSync } from "node:fs";
import { user } from "../src/lib/auth-schema";

/**
 * Grants or removes the admin role for a beta account.
 *
 *   bun run db:promote someone@example.com
 *   bun run db:promote someone@example.com --remove
 */

function envValue(name: string): string | undefined {
  try {
    const raw = readFileSync(new URL("../.env", import.meta.url), "utf8");
    const line = raw.split("\n").find((entry) => entry.startsWith(`${name}=`));
    return line ? line.slice(name.length + 1).trim() : undefined;
  } catch {
    return undefined;
  }
}

const email = process.argv[2];
const remove = process.argv.includes("--remove");
const connectionString = process.env.DATABASE_URL ?? envValue("DATABASE_URL");

if (!email || !connectionString) {
  console.error("Usage: bun run db:promote <email> [--remove]");
  process.exit(1);
}

const pool = new Pool({ connectionString });
const db = drizzle(pool, { schema: { user } });

const [found] = await db.select().from(user).where(eq(user.email, email));
if (!found) {
  console.error(`No account found for ${email}.`);
  await pool.end();
  process.exit(1);
}

await db
  .update(user)
  .set({ role: remove ? "user" : "admin" })
  .where(eq(user.id, found.id));

console.log(`${email} is now ${remove ? "a regular user" : "an admin"}.`);
await pool.end();
