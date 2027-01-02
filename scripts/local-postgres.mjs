// Local PostgreSQL without Docker: downloads/uses embedded Postgres
// binaries via the `embedded-postgres` devDependency and keeps data in
// .local-postgres/ (gitignored). Usage:
//   npm run db:local          # start, print DATABASE_URL, keep running
// Then in another terminal:
//   DATABASE_URL=... npx prisma db push && npm run db:seed && npm run dev
import EmbeddedPostgres from "embedded-postgres";
import path from "node:path";

const port = Number(process.env.LOCAL_PG_PORT ?? 54329);
const databaseDir = path.resolve(process.cwd(), ".local-postgres");
// When root, embedded-postgres runs initdb/postgres as the postgres
// user, which must be able to read the temp password file and traverse
// to the binaries. A restrictive umask (e.g. 077) breaks that.
if (process.getuid?.() === 0) process.umask(0o022);

const pg = new EmbeddedPostgres({
  databaseDir,
  user: "postgres",
  password: "postgres",
  port,
  persistent: true,
  // See run-tests.mjs: only needed when running as root.
  createPostgresUser: process.getuid?.() === 0,
});

await pg.initialise().catch(() => {
  // Already initialised on subsequent runs.
});
await pg.start();
await pg.createDatabase("event_platform").catch(() => {
  // Already exists.
});

console.log(
  `DATABASE_URL=postgresql://postgres:postgres@localhost:${port}/event_platform`,
);
console.log("Local Postgres running. Ctrl+C to stop.");

const shutdown = async () => {
  await pg.stop().catch(() => {});
  process.exit(0);
};
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
