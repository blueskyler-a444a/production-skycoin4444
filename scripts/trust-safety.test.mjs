import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const db = readFileSync(new URL('../server/db.ts', import.meta.url), 'utf8');
const routers = readFileSync(new URL('../server/routers.ts', import.meta.url), 'utf8');

test('explainable moderation audit exists', () => {
  assert.match(db, /export async function getModerationAudit/);
  assert.match(db, /explainable: true/);
  assert.match(routers, /moderationAudit: adminProcedure/);
});

test('appeals and snapshots remain available', () => {
  assert.match(db, /moderationAppeals/);
  assert.match(db, /moderationSnapshots/);
});
