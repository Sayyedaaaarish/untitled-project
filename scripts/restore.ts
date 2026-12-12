import { readFile } from "node:fs/promises";
import { Pool } from "pg";
import { readDatabaseUrl, type BackupFile } from "./backup";

/**
 * Restores a backup created by `bun run db:backup`.
 *
 *   bun run db:restore <backup-file> [target-database-url]
 *
 * Without a target URL the backup is restored over the configured database, so
 * the tables are emptied and refilled inside one transaction.
 */

type Column = { column_name: string; data_type: string };

async function columnsFor(pool: Pool, table: string): Promise<Column[]> {
  const result = await pool.query<Column>(
    `select column_name, data_type from information_schema.columns
     where table_schema = 'public' and table_name = $1`,
    [table],
  );
  return result.rows;
}

async function dependenciesOf(pool: Pool, table: string): Promise<string[]> {
  const result = await pool.query<{ table_name: string }>(
    `select ccu.table_name
     from information_schema.table_constraints tc
     join information_schema.constraint_column_usage ccu
       on ccu.constraint_name = tc.constraint_name
     where tc.constraint_type = 'FOREIGN KEY' and tc.table_name = $1`,
    [table],
  );
  return result.rows.map((row) => row.table_name);
}

function castValue(value: unknown, dataType: string): unknown {
  if (value === null || value === undefined) return null;
  if (dataType === "bigint" || dataType === "numeric" || dataType === "integer" || dataType === "smallint") {
    return Number(value);
  }
  if (dataType === "jsonb" || dataType === "json") {
    return typeof value === "string" ? value : JSON.stringify(value);
  }
  return value;
}

export async function restoreBackup(backup: BackupFile, targetUrl: string): Promise<Record<string, number>> {
  const pool = new Pool({ connectionString: targetUrl });
  try {
    const existing = new Set(
      (await pool.query<{ table_name: string }>(
        `select table_name from information_schema.tables
         where table_schema = 'public' and table_type = 'BASE TABLE'`,
      )).rows.map((row) => row.table_name),
    );
    const missing = Object.keys(backup.tables).filter((table) => !existing.has(table));
    if (missing.length) {
      throw new Error(
        `The target database is missing tables: ${missing.join(", ")}. Run the migrations against it first.`,
      );
    }

    const columnCache = new Map<string, Column[]>();
    for (const table of Object.keys(backup.tables)) {
      columnCache.set(table, await columnsFor(pool, table));
    }

    const pending = new Set(Object.keys(backup.tables));
    const inserted: string[] = [];
    const restored: Record<string, number> = {};

    while (pending.size) {
      let progressed = false;
      for (const table of [...pending]) {
        const deps = (await dependenciesOf(pool, table)).filter((dep) =>
          pending.has(dep),
        );
        if (deps.length) continue;
        const rows = backup.tables[table] as Record<string, unknown>[];
        const columns = columnCache.get(table) ?? [];
        const client = await pool.connect();
        try {
          await client.query("begin");
          await client.query(`truncate table "${table}" cascade`);
          for (const row of rows) {
            const names = Object.keys(row);
            if (!names.length) continue;
            const values = names.map((name) => {
              const column = columns.find((entry) => entry.column_name === name);
              return castValue(row[name], column?.data_type ?? "text");
            });
            const placeholders = names.map((_, index) => `$${index + 1}`).join(", ");
            const quoted = names.map((name) => `"${name}"`).join(", ");
            await client.query(
              `insert into "${table}" (${quoted}) values (${placeholders})`,
              values,
            );
          }
          await client.query("commit");
        } catch (error) {
          await client.query("rollback");
          throw error;
        } finally {
          client.release();
        }
        restored[table] = rows.length;
        inserted.push(table);
        pending.delete(table);
        progressed = true;
      }
      if (!progressed) {
        throw new Error(`Could not resolve insert order for: ${[...pending].join(", ")}`);
      }
    }

    return restored;
  } finally {
    await pool.end();
  }
}

if (process.argv[1]?.endsWith("restore.ts")) {
  const file = process.argv[2];
  if (!file) {
    console.error("Usage: bun run db:restore <backup-file> [target-database-url]");
    process.exit(1);
  }
  const backup = JSON.parse(await readFile(file, "utf8")) as BackupFile;
  const target = process.argv[3] ?? (await readDatabaseUrl());
  const restored = await restoreBackup(backup, target);
  const total = Object.values(restored).reduce((sum, count) => sum + count, 0);
  console.log(`Restored ${total} rows across ${Object.keys(restored).length} tables into ${target.replace(/\/\/[^@]*@/, "//***@")}.`);
}
