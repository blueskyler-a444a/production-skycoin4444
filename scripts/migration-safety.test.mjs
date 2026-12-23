import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const doc = readFileSync(new URL('../DATABASE_MIGRATION_AND_BACKUP.md', import.meta.url), 'utf8');
const check = readFileSync(new URL('../scripts/migration-safety-check.mjs', import.meta.url), 'utf8');

test('migration doc covers backup and restore', () => {
  assert.match(doc, /mysqldump/);
  assert.match(doc, /Restore drill/);
  assert.match(doc, /ENABLE_FINANCIAL_FEATURES=false/);
});

test('safety check script verifies critical tables', () => {
  assert.match(check, /userBlocks/);
  assert.match(check, /directMessages/);
  assert.match(check, /moderationAppeals/);
  assert.match(check, /0011_schema_gap_after_0010/);
  assert.match(check, /statement-breakpoint/);
});
