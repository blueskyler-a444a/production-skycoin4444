import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const db = readFileSync(new URL('../server/db.ts', import.meta.url), 'utf8');
const routers = readFileSync(new URL('../server/routers.ts', import.meta.url), 'utf8');

test('block-aware discovery feed exists', () => {
  assert.match(db, /export async function getDiscoveryFeed/);
  assert.match(db, /notInArray\(posts\.authorId, blockedByViewer\)/);
  assert.match(routers, /discoveryFeed: publicProcedure/);
});

test('personalized feed remains block-aware', () => {
  assert.match(routers, /personalizedList: protectedProcedure/);
  assert.match(db, /notInArray\(posts\.authorId, blockedByViewer\)/);
});
