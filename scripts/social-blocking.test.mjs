import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const router = readFileSync(new URL('../server/routers.ts', import.meta.url), 'utf8');
const db = readFileSync(new URL('../server/db.ts', import.meta.url), 'utf8');
const schema = readFileSync(new URL('../drizzle/schema.ts', import.meta.url), 'utf8');

test('block and unblock endpoints are authenticated and self-blocking is rejected', () => {
  const start = router.indexOf('block: protectedProcedure', router.indexOf('user: router'));
  const end = router.indexOf('report: protectedProcedure', start);
  const procedures = router.slice(start, end);
  assert.match(procedures, /blockUser\(ctx\.user\.id, input\.userId\)/);
  assert.match(procedures, /unblockUser\(ctx\.user\.id, input\.userId\)/);
  assert.match(procedures, /blockedUsers: protectedProcedure/);
  assert.match(db, /if \(!database \|\| blockerId === blockedId\) return false/);
});

test('block relationships persist in the existing user_blocks table and list only the caller’s blocks', () => {
  assert.match(schema, /export const userBlocks = mysqlTable\("user_blocks"/);
  assert.match(db, /database\.insert\(userBlocks\)\.values\(\{ blockerId, blockedId \}\)/);
  assert.match(db, /database\.delete\(userBlocks\)\.where\(and\(eq\(userBlocks\.blockerId, blockerId\), eq\(userBlocks\.blockedId, blockedId\)\)\)/);
  assert.match(db, /eq\(userBlocks\.blockerId, blockerId\)/);
});

test('personalized feed excludes both users blocked by the viewer and users who blocked the viewer', () => {
  assert.match(router, /personalizedList: protectedProcedure/);
  assert.match(router, /userId: ctx\.user\.id/);
  assert.match(db, /notInArray\(posts\.authorId, blockedByViewer\)/);
  assert.match(db, /notInArray\(posts\.authorId, blockedViewer\)/);
});

test('blocked users cannot open profiles’ post feeds or interact with blocked authors’ posts', () => {
  assert.match(db, /viewerId && viewerId !== userId && await areUsersBlocked\(viewerId, userId\)/);
  assert.match(db, /targetPost\.authorId !== userId && await areUsersBlocked\(userId, targetPost\.authorId\)/);
  assert.match(db, /targetPost\.authorId !== data\.authorId && await areUsersBlocked\(data\.authorId, targetPost\.authorId\)/);
});

test('authenticated Social Feed V2 uses the block-aware feed endpoint', () => {
  const page = readFileSync(new URL('../client/src/pages/SocialFeedV2.tsx', import.meta.url), 'utf8');
  assert.match(page, /feed\.personalizedList\.useQuery/);
  assert.match(page, /enabled: isAuthenticated/);
  assert.match(page, /const feed = isAuthenticated \? personalFeed : publicFeed/);
});

test('Social Feed V2 exposes block controls and a caller-scoped blocked-account manager', () => {
  const page = readFileSync(new URL('../client/src/pages/SocialFeedV2.tsx', import.meta.url), 'utf8');
  assert.match(page, /trpc\.user\.block\.useMutation/);
  assert.match(page, /trpc\.user\.unblock\.useMutation/);
  assert.match(page, /trpc\.user\.blockedUsers\.useQuery/);
  assert.match(page, /window\.confirm/);
  assert.match(page, /Blocked accounts/);
  assert.match(page, /Unblock/);
  assert.match(page, /utils\.user\.blockedUsers\.invalidate\(\)/);
});
