import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const social = readFileSync(new URL('../server/social44-routes.ts', import.meta.url), 'utf8');
const routers = readFileSync(new URL('../server/routers.ts', import.meta.url), 'utf8');
const db = readFileSync(new URL('../server/db.ts', import.meta.url), 'utf8');
const engine = readFileSync(new URL('../server/social-engine.ts', import.meta.url), 'utf8');

test('private DM reads are limited to the authenticated user and selected partner', () => {
  assert.match(social, /getDMs: protectedProcedure/);
  assert.match(social, /eq\(directMessages\.senderId, ctx\.user\.id\)/);
  assert.match(social, /eq\(directMessages\.recipientId, ctx\.user\.id\)/);
  assert.match(social, /areUsersBlocked\(ctx\.user\.id, input\.withUserId\)/);
});

test('private DM input bounds recipients, content and pagination', () => {
  assert.match(social, /recipientId: z\.number\(\)\.int\(\)\.positive\(\)/);
  assert.match(social, /content: z\.string\(\)\.trim\(\)\.min\(1\)\.max\(4000\)/);
  assert.match(social, /withUserId: z\.number\(\)\.int\(\)\.positive\(\), limit: z\.number\(\)\.int\(\)\.min\(1\)\.max\(100\)/);
  assert.match(social, /disappearsInMinutes: z\.number\(\)\.int\(\)\.min\(1\)\.max\(10080\)/);
});

test('legacy channel message reads and writes require current community membership', () => {
  assert.match(engine, /getMessages[\s\S]*?eq\(schema\.communityMembers\.userId, userId\)/);
  assert.match(engine, /sendMessage[\s\S]*?eq\(schema\.communityMembers\.userId, senderId\)/);
  assert.match(engine, /Reply target does not belong to this channel/);
});

test('notification read mutation is scoped to the authenticated account', () => {
  assert.match(routers, /markNotificationRead: protectedProcedure[\s\S]*?db\.markNotificationRead\(input\.id, ctx\.user\.id\)/);
  assert.match(db, /export async function markNotificationRead\(notificationId: number, userId: number\)/);
});

test('dashboard does not grant founder UI based on a self-comparison', () => {
  assert.doesNotMatch(readFileSync(new URL('../client/src/pages/Dashboard.tsx', import.meta.url), 'utf8'), /user\.openId === user\.openId/);
});

test('settings expose persisted preferences and clearly disclose unavailable security integrations', () => {
  const settings = readFileSync(new URL('../client/src/pages/Settings.tsx', import.meta.url), 'utf8');
  assert.match(settings, /trpc\.user\.getPreferences\.useQuery/);
  assert.match(settings, /trpc\\.user\\.updatePreferences\\.useMutation/);
  assert.match(settings, /Security integrations are not connected/);
  assert.match(settings, /Verified login history is not available yet/);
});

test('preference endpoints derive account ownership from authenticated context', () => {
  assert.match(routers, /getPreferences: protectedProcedure\.query\(async \(\{ ctx \}\) => db\.getUserPreferences\(ctx\.user\.id\)\)/);
  assert.match(routers, /updatePreferences: protectedProcedure[\s\S]*?db\.updateUserPreferences\(ctx\.user\.id, input\)/);
});

test('settings load and persist privacy and notification preferences', () => {
  const settings = readFileSync(new URL('../client/src/pages/Settings.tsx', import.meta.url), 'utf8');
  assert.match(settings, /trpc\.user\.getPreferences\.useQuery/);
  assert.match(settings, /trpc\.user\.updatePreferences\.useMutation/);
  for (const key of ['notifyTips', 'notifyActivity', 'notifyFollows', 'notifyMessages', 'notifySystem', 'privacyMode', 'showOnlineStatus', 'allowDMs']) {
    assert.match(settings, new RegExp('changePreference\\("' + key + '"'));
  }
});

test('private message sending respects the recipient allow-DM preference', () => {
  const routes = readFileSync(new URL('../server/social44-routes.ts', import.meta.url), 'utf8');
  assert.match(routes, /import \{ getDb, areUsersBlocked, getUserPreferences \} from "\.\/db"/);
  assert.match(routes, /input\.recipientId === ctx\.user\.id/);
  assert.match(routes, /getUserPreferences\(input\.recipientId\)/);
  assert.match(routes, /if \(!recipientPreferences\.allowDMs\)/);
  assert.match(routes, /not accepting private messages/);
});

test('conversation pagination is bounded', () => {
  const routes = readFileSync(new URL('../server/social44-routes.ts', import.meta.url), 'utf8');
  assert.match(routes, /getConversations: protectedProcedure[\s\S]*?limit: z\.number\(\)\.int\(\)\.min\(1\)\.max\(100\)\.default\(20\), offset: z\.number\(\)\.int\(\)\.min\(0\)\.max\(100000\)\.default\(0\)/);
});

test('privacy-mode authors are excluded from public and discovery feeds', () => {
  assert.match(db, /privacyRestrictedAuthors[\s\S]*?eq\(userPreferences\.privacyMode, true\)/);
  assert.match(db, /notInArray\(posts\.authorId, privacyRestrictedAuthors\)/);
  assert.match(db, /getDiscoveryFeed[\s\S]*?isNull\(posts\.expiresAt\)/);
});

test('public feed does not use shared cached data that bypasses privacy filters', () => {
  const feedSection = routers.slice(routers.indexOf('  feed: router({'), routers.indexOf('  //', routers.indexOf('  feed: router({') + 10));
  assert.doesNotMatch(feedSection, /cache\.get<unknown\[\]>\(cacheKeys\.trending\("feed_global"\)\)/);
});

test('public presence counts respect each account online-visibility preference', () => {
  assert.match(routers, /async function getPublicOnlineUserCount\(\)[\s\S]*?db\.getUserPreferences\(userId\)/);
  assert.match(routers, /return preferences\.showOnlineStatus/);
  assert.match(routers, /onlineUsers: await getPublicOnlineUserCount\(\)/);
  assert.match(routers, /Fail closed: do not expose presence when preference lookup fails/);
});

test('realtime presence does not globally broadcast identifiable user events', () => {
  const realtime = readFileSync(new URL('../server/realtime-engine.ts', import.meta.url), 'utf8');
  assert.doesNotMatch(realtime, /publish\("presence:(?:online|offline|status_change)",\s*"global",\s*\{\s*userId/);
  assert.match(realtime, /Global offline broadcasts are disabled until recipient visibility is enforced/);
  assert.match(realtime, /Global status broadcasts are disabled until recipient visibility is enforced/);
});
test('notification inserts enforce recipient category preferences', () => {
  const start = db.indexOf('export async function createNotification');
  const end = db.indexOf('// MODERATION & AI', start);
  const notificationCode = db.slice(start, end);
  for (const required of ['getUserPreferences(data.userId)', 'preferences.notifyFollows', 'preferences.notifyTips', 'preferences.notifyActivity', 'preferences.notifySystem', 'if (!preferenceEnabled) return null']) assert.ok(notificationCode.includes(required), required);
});

test('activity notification preference exists in schema and migration', () => {
  const schema = readFileSync(new URL('../drizzle/schema.ts', import.meta.url), 'utf8');
  const migration = readFileSync(new URL('../drizzle/0013_user_preferences.sql', import.meta.url), 'utf8');
  assert.ok(schema.includes('notifyActivity: boolean("notifyActivity")'));
  assert.ok(migration.includes('`notifyActivity` boolean NOT NULL DEFAULT true'));
});
