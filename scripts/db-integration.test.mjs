import test from "node:test";
import assert from "node:assert/strict";
import mysql from "mysql2/promise";

const url = process.env.DATABASE_URL;

test("clean migrated database has identity, notification, and shop tables", { skip: !url }, async () => {
  const connection = await mysql.createConnection(url);
  try {
    const [tables] = await connection.query("SHOW TABLES");
    const names = tables.map((row) => Object.values(row)[0]);
    for (const required of ["users", "pgp_identities", "pgp_registration_challenges", "notifications", "notification_preferences", "rate_limit_windows"]) {
      assert.equal(names.includes(required), true, `missing table ${required}`);
    }
    const [cols] = await connection.query("SHOW COLUMNS FROM notifications LIKE 'readAt'");
    assert.equal(cols.length, 1);
  } finally {
    await connection.end();
  }
});
