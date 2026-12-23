#!/usr/bin/env node
import { readFileSync, existsSync } from 'node:fs';

const required = [
  'DATABASE_MIGRATION_AND_BACKUP.md',
  'drizzle/schema.ts',
];
let failed = 0;
for (const f of required) {
  const ok = existsSync(f);
  console.log(`${ok ? 'PASS' : 'FAIL'} ${f}`);
  if (!ok) failed++;
}
const schema = existsSync('drizzle/schema.ts') ? readFileSync('drizzle/schema.ts', 'utf8') : '';
const tables = ['userBlocks', 'directMessages', 'contentReports', 'moderationAppeals', 'skySchoolCourses'];
for (const t of tables) {
  const ok = schema.includes(t);
  console.log(`${ok ? 'PASS' : 'FAIL'} schema contains ${t}`);
  if (!ok) failed++;
}
const journalOk = existsSync('drizzle/meta/_journal.json') && readFileSync('drizzle/meta/_journal.json', 'utf8').includes('0011_schema_gap_after_0010');
console.log(`${journalOk ? 'PASS' : 'FAIL'} journal includes 0011_schema_gap_after_0010`);
if (!journalOk) failed++;
for (const file of ['drizzle/0008_pgp_identity_auth.sql', 'drizzle/0009_charity_campaign_review_workflow.sql', 'drizzle/0010_moderation_appeals_and_snapshots.sql', 'drizzle/0011_schema_gap_after_0010.sql']) {
  const ok = existsSync(file) && readFileSync(file, 'utf8').includes('--> statement-breakpoint');
  console.log(`${ok ? 'PASS' : 'FAIL'} ${file} has statement breakpoints`);
  if (!ok) failed++;
}
console.log(failed ? `\n${failed} checks failed` : '\nAll migration safety checks passed');
process.exit(failed ? 1 : 0);
