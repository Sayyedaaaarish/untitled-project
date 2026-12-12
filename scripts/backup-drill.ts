import { Pool } from "pg";
import { spawn } from "node:child_process";
import { createBackup, readDatabaseUrl, writeBackupFile } from "./backup";
import { restoreBackup } from "./restore";

/**
 * Full backup and recovery drill.
 *
 *   bun run db:backup-drill
 *
 * Backs up the live database, restores it into a throwaway database on the same
 * server, compares every table row count, and deletes the throwaway database.
 * Nothing in the live database is modified.
 */

const DRILL_DATABASE = `wealthos_restore_drill_${Date.now()}`;

function run(command: string, args: string[], env: NodeJS.ProcessEnv): Promise<void> {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { env, stdio: "inherit" });
    child.on("error", reject);
    child.on("exit", (code) =>
      code === 0 ? resolve() : reject(new Error(`${command} ${args.join(" ")} exited with ${code}`)),
    );
  });
}

const sourceUrl = await readDatabaseUrl();
const admin = new Pool({ connectionString: sourceUrl });
const scratchUrl = sourceUrl.replace(/\/[^/?]+(\?|$)/, `/${DRILL_DATABASE}$1`);

let created = false;
try {
  console.log("1/4 Backing up the live database…");
  const backup = await createBackup(sourceUrl);
  const file = await writeBackupFile(backup);
  const sourceCounts = backup.rowCounts;

  console.log(`2/4 Creating the throwaway database ${DRILL_DATABASE}…`);
  await admin.query(`create database "${DRILL_DATABASE}"`);
  created = true;

  console.log("3/4 Applying the migrations to the throwaway database…");
  await run("bun", ["run", "db:migrate"], { ...process.env, DATABASE_URL: scratchUrl });

  console.log("4/4 Restoring the backup and comparing row counts…");
  const restored = await restoreBackup(backup, scratchUrl);

  const mismatches = Object.keys(sourceCounts).filter(
    (table) => sourceCounts[table] !== (restored[table] ?? 0),
  );
  if (mismatches.length) {
    console.error("Row counts do not match after restore:", mismatches);
    process.exitCode = 1;
  } else {
    const total = Object.values(sourceCounts).reduce((sum, count) => sum + count, 0);
    console.log(
      `Recovery verified: ${Object.keys(sourceCounts).length} tables, ${total} rows restored and matched.`,
    );
    console.log(`Backup file kept at ${file}`);
  }
} finally {
  if (created) {
    await admin.query(`drop database if exists "${DRILL_DATABASE}" with (force)`);
    console.log(`Dropped the throwaway database ${DRILL_DATABASE}.`);
  }
  await admin.end();
}
