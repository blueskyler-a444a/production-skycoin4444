/**
 * Runtime migrator for managed hosts whose production image does not include drizzle-kit.
 * Applies journaled SQL from ./drizzle and exits. Does not start the HTTP server.
 */
import { drizzle } from "drizzle-orm/mysql2";
import { migrate } from "drizzle-orm/mysql2/migrator";
import mysql from "mysql2/promise";
import path from "node:path";

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    console.error("DATABASE_URL is required to run migrations");
    process.exit(1);
  }

  const migrationsFolder = process.env.DRIZZLE_MIGRATIONS_FOLDER
    || path.resolve(process.cwd(), "drizzle");

  const connection = await mysql.createConnection(url);
  try {
    const db = drizzle(connection);
    await migrate(db, { migrationsFolder });
    console.log("Drizzle migrations applied");
  } finally {
    await connection.end();
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
});
