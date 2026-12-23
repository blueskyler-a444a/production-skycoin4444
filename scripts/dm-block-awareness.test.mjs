import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const social44 = readFileSync(new URL('../server/social44-routes.ts', import.meta.url), 'utf8');
const routers = readFileSync(new URL('../server/routers.ts', import.meta.url), 'utf8');
const db = readFileSync(new URL('../server/db.ts', import.meta.url), 'utf8');

test('private DM send and retrieve enforce either-direction blocks', () => {
  assert.match(social44, /areUsersBlocked\(ctx\.user\.id, input\.recipientId\)/);
  assert.match(social44, /Cannot message this user due to a block/);
  assert.match(social44, /areUsersBlocked\(ctx\.user\.id, input\.withUserId\)/);
  assert.match(social44, /return \[\]/);
});

test('conversation list hides partners with block relationships', () => {
  assert.match(social44, /getConversations: protectedProcedure/);
  assert.match(social44, /areUsersBlocked\(ctx\.user\.id, partnerId\)/);
  assert.match(social44, /filtered\.push\(\{ partnerId, lastMessageAt: lastAt \}\)/);
});

test('startConversation rejects blocked recipients', () => {
  assert.match(routers, /if \(await areUsersBlocked\(ctx\.user\.id, input\.recipientId\)\)/);
  assert.match(routers, /Cannot start conversation: users are blocked/);
});

test('areUsersBlocked helper covers both directions', () => {
  assert.match(db, /export async function areUsersBlocked/);
  assert.match(db, /eq\(userBlocks\.blockerId, firstUserId\), eq\(userBlocks\.blockedId, secondUserId\)/);
  assert.match(db, /eq\(userBlocks\.blockerId, secondUserId\), eq\(userBlocks\.blockedId, firstUserId\)/);
});
