import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const social44 = readFileSync(new URL('../server/social44-routes.ts', import.meta.url), 'utf8');

test('DM quality controls exist', () => {
  assert.match(social44, /markDMRead: protectedProcedure/);
  assert.match(social44, /softDeleteDM: protectedProcedure/);
  assert.match(social44, /reportDM: protectedProcedure/);
  assert.match(social44, /deletedBySender/);
  assert.match(social44, /deletedByRecipient/);
  assert.match(social44, /readAt: new Date\(\)/);
});

test('getDMs filters soft-deleted messages for the viewer', () => {
  assert.match(social44, /m\.deletedBySender/);
  assert.match(social44, /m\.deletedByRecipient/);
});
