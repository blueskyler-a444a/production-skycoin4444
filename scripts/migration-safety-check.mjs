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
console.log(failed ? `\n${failed} checks failed` : '\nAll migration safety checks passed');
process.exit(failed ? 1 : 0);
