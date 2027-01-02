// Acceptance test runner: embedded Postgres -> prisma db push ->
// prisma generate -> node:test via tsx. No Docker required.
import { execSync } from "node:child_process";
import EmbeddedPostgres from "embedded-postgres";
import path from "node:path";
import os from "node:os";
import fs from "node:fs";

const port = 54330;
const databaseDir = fs.mkdtempSync(path.join(os.tmpdir(), "event-platform-pg-"));
// When root, embedded-postgres runs initdb/postgres as the postgres
// user, which must be able to read the temp password file and traverse
// to the binaries. A restrictive umask (e.g. 077) breaks that.
if (process.getuid?.() === 0) process.umask(0o022);

const pg = new EmbeddedPostgres({
  databaseDir,
  user: "postgres",
  password: "postgres",
  port,
  persistent: false,
  // Postgres refuses to run as root; embedded-postgres can create a
  // dedicated user for that case. Only enable when actually root so
  // normal developer machines are unaffected.
  createPostgresUser: process.getuid?.() === 0,
});

await pg.initialise();
await pg.start();
await pg.createDatabase("event_platform_test");
const databaseUrl = `postgresql://postgres:postgres@localhost:${port}/event_platform_test`;
const env = { ...process.env, DATABASE_URL: databaseUrl };

try {
  execSync("npx prisma generate", { stdio: "inherit", env });
  execSync("npx prisma db push", { stdio: "inherit", env });
  execSync("npx tsx --test --test-concurrency=1 tests/acceptance.test.mts tests/auth.test.mts", { stdio: "inherit", env });
} finally {
  await pg.stop().catch(() => {});
  fs.rmSync(databaseDir, { recursive: true, force: true });
}
