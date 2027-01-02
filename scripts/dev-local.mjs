// One-command local dev, no Docker and no manual DATABASE_URL:
//   npm run dev:local
// Starts embedded Postgres (data in .local-postgres/), runs
// prisma generate + db push + seed with DATABASE_URL set in-process,
// then starts `next dev`. Works the same in PowerShell, cmd and bash.
// Note: seed resets the seed event and its orders on every run.
import { execSync, spawn } from "node:child_process";
import EmbeddedPostgres from "embedded-postgres";
import path from "node:path";

const port = Number(process.env.LOCAL_PG_PORT ?? 54329);
const databaseDir = path.resolve(process.cwd(), ".local-postgres");
// See local-postgres.mjs: root needs a permissive umask for the
// postgres user's temp password file.
if (process.getuid?.() === 0) process.umask(0o022);

const pg = new EmbeddedPostgres({
  databaseDir,
  user: "postgres",
  password: "postgres",
  port,
  persistent: true,
  createPostgresUser: process.getuid?.() === 0,
});

await pg.initialise().catch(() => {
  // Already initialised on subsequent runs.
});
await pg.start();
await pg.createDatabase("event_platform").catch(() => {
  // Already exists.
});

const env = {
  ...process.env,
  DATABASE_URL: `postgresql://postgres:postgres@localhost:${port}/event_platform`,
};

let dev;
const shutdown = async () => {
  dev?.kill("SIGTERM");
  await pg.stop().catch(() => {});
  process.exit(0);
};
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

try {
  execSync("npx prisma generate", { stdio: "inherit", env });
  execSync("npx prisma db push", { stdio: "inherit", env });
  execSync("npx tsx prisma/seed.ts", { stdio: "inherit", env });
} catch {
  await pg.stop().catch(() => {});
  process.exit(1);
}

console.log("\nSeed 공연: http://localhost:3000/events/spring-live-2027");
console.log("종료: Ctrl+C (Postgres도 같이 꺼집니다)\n");

// shell:true so npx resolves to npx.cmd on Windows.
dev = spawn("npx next dev", { stdio: "inherit", env, shell: true });
dev.on("exit", async (code) => {
  await pg.stop().catch(() => {});
  process.exit(code ?? 0);
});
