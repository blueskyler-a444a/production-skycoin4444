import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import mysql from "mysql2/promise";

const connectionString = process.env.REWARDS_TEST_DATABASE_URL;
const REQUIRED_PREFIX = "skycoin_rewards_test_";
const allowedHosts = new Set(["localhost", "127.0.0.1", "::1"]);

function parseSafeDatabaseUrl(value) {
  let url;
  try {
    url = new URL(value);
  } catch {
    throw new Error("REWARDS_TEST_DATABASE_URL must be a valid mysql:// URL");
  }
  if (url.protocol !== "mysql:") throw new Error("Rewards schema test only accepts mysql:// URLs");
  const host = url.hostname.replace(/^\[|\]$/g, "");
  const database = decodeURIComponent(url.pathname.replace(/^\//, ""));
  if (!allowedHosts.has(host)) throw new Error("Refusing non-local MySQL host");
  if (!database.startsWith(REQUIRED_PREFIX) || database.length <= REQUIRED_PREFIX.length) {
    throw new Error(`Refusing database name; it must start with ${REQUIRED_PREFIX}`);
  }
  return {
    host,
    port: Number(url.port || 3306),
    user: decodeURIComponent(url.username),
    password: decodeURIComponent(url.password),
    database,
    connectTimeout: 5000,
    multipleStatements: false,
  };
}

test("manual rewards DDL is accepted by an explicitly disposable local MySQL database", {
  skip: !connectionString ? "Set REWARDS_TEST_DATABASE_URL to an empty local disposable database" : false,
}, async () => {
  const config = parseSafeDatabaseUrl(connectionString);
  const ddl = await readFile(new URL("../drizzle/manual/0058_rewards_simulation_ledger.sql", import.meta.url), "utf8");
  const statements = ddl
    .split(/^--> statement-breakpoint\s*$/m)
    .map((statement) => statement.trim())
    .filter(Boolean);
  assert.equal(statements.length, 6, "expected the reviewed six-statement DDL");

  const connection = await mysql.createConnection(config);
  try {
    const [versionRows] = await connection.query("SELECT VERSION() AS version");
    const version = versionRows[0]?.version;
    assert.equal(typeof version, "string");
    assert.ok(version.length > 0, "MySQL version must be recorded");

    const [existing] = await connection.execute(
      "SELECT TABLE_NAME FROM information_schema.TABLES WHERE TABLE_SCHEMA = ? AND TABLE_NAME IN (?, ?, ?)",
      [config.database, "rewards_simulation_events", "rewards_simulation_daily_usage", "rewards_simulation_reviews"],
    );
    assert.equal(existing.length, 0, "database must be empty of rewards tables before the test");

    for (const statement of statements) {
      await connection.query(statement);
    }

    const expected = [
      "rewards_simulation_events",
      "rewards_simulation_daily_usage",
      "rewards_simulation_reviews",
    ];
    for (const table of expected) {
      const [rows] = await connection.query(`SHOW CREATE TABLE \`${table}\``);
      assert.equal(rows.length, 1, `table should exist: ${table}`);
      assert.ok(rows[0]["Create Table"].includes("CREATE TABLE"), `SHOW CREATE TABLE returned DDL for ${table}`);
    }

    const [indexes] = await connection.execute(
      "SELECT TABLE_NAME, INDEX_NAME, NON_UNIQUE FROM information_schema.STATISTICS WHERE TABLE_SCHEMA = ? AND TABLE_NAME IN (?, ?, ?)",
      [config.database, ...expected],
    );
    assert.ok(indexes.some((row) => row.TABLE_NAME === "rewards_simulation_events" && row.NON_UNIQUE === 0));
    assert.ok(indexes.some((row) => row.TABLE_NAME === "rewards_simulation_daily_usage" && row.INDEX_NAME === "PRIMARY"));
    console.log(`Validated rewards DDL on MySQL ${version}; database=${config.database}`);
  } finally {
    await connection.end();
  }
});
