import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const page = readFileSync(new URL('../client/src/pages/SocialFeedV2.tsx', import.meta.url), 'utf8');
const socialPage = readFileSync(new URL('../client/src/pages/Social.tsx', import.meta.url), 'utf8');
const router = readFileSync(new URL('../server/routers.ts', import.meta.url), 'utf8');
const db = readFileSync(new URL('../server/db.ts', import.meta.url), 'utf8');

test('Social Feed V2 reads persisted public posts and persisted hashtag trends', () => {
  assert.match(page, /trpc\.feed\.list\.useQuery/);
  assert.match(page, /trpc\.feed\.trending\.useQuery/);
  assert.match(page, /post\.likeCount/);
  assert.match(page, /post\.commentCount/);
  assert.doesNotMatch(page, /Alex Chen|Jordan Smith|Taylor Moon|245000|189000|12450|8934/);
});

test('Social Feed V2 uses persisted create, like, comment, and bookmark procedures', () => {
  for (const procedure of ['feed.create.useMutation', 'feed.like.useMutation', 'feed.comment.useMutation', 'feed.bookmark.useMutation']) {
    assert.ok(page.includes(procedure), `missing ${procedure}`);
  }
  assert.doesNotMatch(page, /setPosts\(|setPosts\s*\(/);
});

test('Social Feed V2 does not advertise sample creators, fabricated engagement, or local-only interactions', () => {
  assert.doesNotMatch(page, /Suggested Creators|Preview mode|sample content|local demonstrations|followers: ['"]\d+[KMB]/i);
  assert.match(page, /No public posts yet/);
  assert.match(page, /Sign in to publish a post/);
});

test('post creation fails closed when moderation is unavailable', () => {
  const createStart = router.indexOf('create: protectedProcedure', router.indexOf('// SOCIAL FEED'));
  const createEnd = router.indexOf('like: protectedProcedure', createStart);
  const createProcedure = router.slice(createStart, createEnd);
  assert.match(createProcedure, /catch\s*\{[\s\S]*?Post review is temporarily unavailable/);
  assert.match(createProcedure, /if\s*\(!result\?\.id\)[\s\S]*?Post could not be saved/);
  assert.match(db, /export async function createPost[\s\S]*?if \(!db\) return null/);
});

test('Social community feed exposes post and comment recovery states', () => {
  assert.match(socialPage, /Loading comments/);
  assert.match(socialPage, /Comments could not load/);
  assert.match(socialPage, /Like could not be saved/);
  assert.match(socialPage, /Comment could not be posted/);
  assert.match(socialPage, /Bookmark could not be saved/);
  assert.match(socialPage, /postError/);
});
