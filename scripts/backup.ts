import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { Pool } from "pg";

/**
 * Logical backup of the whole WEALTHOS database.
 *
 *   bun run db:backup
 *
 * Writes a JSON file with every row of every table to `backups/`. The folder is
 * git-ignored because it contains user data. Restore it with:
 *
 *   bun run db:restore <backup-file> [target-database-url]
 */

export type BackupFile = {
  createdAt: string;
  database: string;
  tables: Record<string, unknown[]>;
  rowCounts: Record<string, number>;
};

export async function readDatabaseUrl(): Promise<string> {
  const url = process.env.DATABASE_URL;
  if (url) return url;
  const { readFile } = await import("node:fs/promises");
  const raw = await readFile(new URL("../.env", import.meta.url), "utf8");
  const line = raw.split("\n").find((entry) => entry.startsWith("DATABASE_URL="));
  if (!line) throw new Error("DATABASE_URL is not set.");
  return line.slice("DATABASE_URL=".length).trim();
}

export async function listTables(pool: Pool): Promise<string[]> {
  const result = await pool.query<{ table_name: string }>(
    `select table_name from information_schema.tables
     where table_schema = 'public' and table_type = 'BASE TABLE'
     order by table_name`,
  );
  return result.rows.map((row) => row.table_name);
}

export async function createBackup(url: string): Promise<BackupFile> {
  const pool = new Pool({ connectionString: url });
  try {
    const tables = await listTables(pool);
    const data: Record<string, unknown[]> = {};
    const rowCounts: Record<string, number> = {};
    for (const table of tables) {
      const result = await pool.query(`select * from "${table}"`);
      data[table] = result.rows;
      rowCounts[table] = result.rows.length;
    }
    return {
      createdAt: new Date().toISOString(),
      database: new URL(url).pathname.replace(/^\//, ""),
      tables: data,
      rowCounts,
    };
  } finally {
    await pool.end();
  }
}

export async function writeBackupFile(backup: BackupFile): Promise<string> {
  const dir = path.join(process.cwd(), "backups");
  await mkdir(dir, { recursive: true });
  const stamp = backup.createdAt.replace(/[:.]/g, "-");
  const file = path.join(dir, `wealthos-backup-${stamp}.json`);
  await writeFile(file, JSON.stringify(backup, null, 2), "utf8");
  return file;
}

if (process.argv[1]?.endsWith("backup.ts")) {
  const url = await readDatabaseUrl();
  const backup = await createBackup(url);
  const file = await writeBackupFile(backup);
  const total = Object.values(backup.rowCounts).reduce((sum, count) => sum + count, 0);
  console.log(`Backup written to ${file}`);
  console.log(`${Object.keys(backup.tables).length} tables, ${total} rows.`);
}
