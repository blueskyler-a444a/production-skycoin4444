import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("Sprint 112 restore drill requires a separate disposable target", () => {
  const script = read("scripts/mysql-backup-restore-drill.py");
  assert.match(script, /RESTORE_DATABASE_URL/);
  assert.match(script, /RESTORE_TARGET_CONFIRM/);
  assert.match(script, /skycoin4444-disposable/);
  assert.match(script, /Restore target must not be the source database/);
  assert.match(script, /secrets\.token_hex/);
  assert.match(script, /DROP DATABASE/);
  assert.match(script, /finally:/);
  assert.match(script, /MYSQL_PWD/);
  assert.doesNotMatch(script, /-p\{password\}/);
});

test("plain and encrypted drill wrappers share the guarded restore runner", () => {
  assert.match(read("scripts/db-backup-restore-drill.sh"), /mysql-backup-restore-drill\.py/);
  assert.match(read("scripts/encrypted-backup-drill.sh"), /mysql-backup-restore-drill\.py/);
  assert.match(read("scripts/encrypted-backup-drill.sh"), /--encrypted/);
});

test("Sprint 112 records why the Railway sandbox is not restore evidence", () => {
  const doc = read("DATABASE_BACKUP_RESTORE_READINESS.md");
  assert.match(doc, /data: empty/);
  assert.match(doc, /Point-in-time recovery: disabled/);
  assert.match(doc, /automatic volume backup schedules: none/i);
  assert.match(doc, /separate target/);
});
