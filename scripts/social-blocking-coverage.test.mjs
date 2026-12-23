import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const db = readFileSync(new URL('../server/db.ts', import.meta.url), 'utf8');
const router = readFileSync(new URL('../server/routers.ts', import.meta.url), 'utf8');

test('blocking removes existing follows in both directions and reconciles counters', () => {
  const start = db.indexOf('export async function blockUser');
  const end = db.indexOf('export async function unblockUser', start);
  const fn = db.slice(start, end);
  assert.match(fn, /database\.delete\(follows\)/);
  assert.match(fn, /follows\.followerId, blockerId/);
  assert.match(fn, /follows\.followerId, blockedId/);
  assert.match(fn, /followingCount: sql`GREATEST/);
  assert.match(fn, /followerCount: sql`GREATEST/);
});

test('blocked accounts cannot establish new follows', () => {
  const start = db.indexOf('export async function followUser');
  const end = db.indexOf('export async function getFollowers', start);
  assert.match(db.slice(start, end), /areUsersBlocked\(followerId, followingId\)/);
});

test('follower and following lists exclude either-direction blocks at query time', () => {
  const followers = db.slice(db.indexOf('export async function getFollowers'), db.indexOf('export async function getFollowing'));
  const following = db.slice(db.indexOf('export async function getFollowing'), db.indexOf('export async function isFollowing'));
  for (const fn of [followers, following]) {
    assert.match(fn, /notInArray/);
    assert.match(fn, /userBlocks\.blockerId/);
    assert.match(fn, /userBlocks\.blockedId/);
  }
});

test('reposts and quotes reject targets blocked in either direction', () => {
  for (const name of ['repostPost', 'quotePost']) {
    const start = db.indexOf(`export async function ${name}`);
    const end = db.indexOf('\nexport async function ', start + 10);
    assert.match(db.slice(start, end), /areUsersBlocked\(userId, target\.authorId\)/);
  }
});

test('comment retrieval hides blocked authors and parent posts for authenticated viewers', () => {
  const start = db.indexOf('export async function getComments');
  const end = db.indexOf('// ═', start);
  assert.match(db.slice(start, end), /areUsersBlocked\(viewerId, parentPost\.authorId\)/);
  assert.match(db.slice(start, end), /commentRows = commentRows\.filter/);
  assert.match(router, /db\.getComments\(input\.postId, input\.limit, input\.offset, ctx\.user\?\.id\)/);
});

test('notifications hide activity from blocked actors', () => {
  const start = db.indexOf('export async function getUserNotifications');
  const end = db.indexOf('export async function markNotificationRead', start);
  const fn = db.slice(start, end);
  assert.match(fn, /notifications\.actorId/);
  assert.match(fn, /notInArray\(notifications\.actorId/);
  assert.match(fn, /userBlocks/);
});
