import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const schema = readFileSync(new URL('../drizzle/schema.ts', import.meta.url), 'utf8');
const db = readFileSync(new URL('../server/db.ts', import.meta.url), 'utf8');
const router = readFileSync(new URL('../server/routers.ts', import.meta.url), 'utf8');
const page = readFileSync(new URL('../client/src/pages/SocialFeedV2.tsx', import.meta.url), 'utf8');
const admin = readFileSync(new URL('../client/src/pages/AdvancedAdminPanel.tsx', import.meta.url), 'utf8');
const migration = readFileSync(new URL('../drizzle/0010_moderation_appeals_and_snapshots.sql', import.meta.url), 'utf8');

test('moderation snapshot and appeal tables are schema-backed and uniquely scoped per report', () => {
  assert.match(schema, /moderationSnapshots = mysqlTable\("moderation_snapshots"/);
  assert.match(schema, /moderationAppeals = mysqlTable\("moderation_appeals"/);
  assert.match(schema, /reportId: int\("reportId"\)\.notNull\(\)\.unique\(\)/);
  assert.match(migration, /moderation_snapshots_report_unique/);
  assert.match(migration, /moderation_appeals_report_unique/);
});

test('removal snapshots original post data transactionally before changing visibility or content', () => {
  const start = db.indexOf('export async function resolveContentReport');
  const end = db.indexOf('export async function createModerationAppeal', start);
  const fn = db.slice(start, end);
  assert.ok(fn.indexOf('tx.insert(moderationSnapshots)') >= 0);
  assert.ok(fn.indexOf('tx.insert(moderationSnapshots)') < fn.indexOf('content: "[Removed by moderation]"'));
  assert.match(fn, /thumbnailUrl: post\.thumbnailUrl/);
  assert.match(fn, /visibility: post\.visibility/);
});

test('appeals are limited to the original author and actioned removals with snapshots', () => {
  const start = db.indexOf('export async function createModerationAppeal');
  const end = db.indexOf('export async function getAppealableRemovals', start);
  const fn = db.slice(start, end);
  assert.match(fn, /report\.status !== "actioned"/);
  assert.match(fn, /snapshot\.authorId !== data\.appellantId/);
  assert.match(fn, /An appeal already exists/);
  assert.match(db, /eq\(moderationSnapshots\.authorId, authorId\)/);
});

test('approved appeals restore preserved post content and write a moderator audit event', () => {
  const start = db.indexOf('export async function resolveModerationAppeal');
  const end = db.indexOf('export async function getPostById', start);
  const fn = db.slice(start, end);
  assert.match(fn, /data\.decision === "approved"/);
  assert.match(fn, /content: snapshot\.content/);
  assert.match(fn, /mediaUrl: snapshot\.mediaUrl/);
  assert.match(fn, /thumbnailUrl: snapshot\.thumbnailUrl/);
  assert.match(fn, /visibility: snapshot\.visibility/);
  assert.match(fn, /tx\.insert\(moderationLogs\)/);
});

test('appeal endpoints are authenticated for authors and admin-only for review', () => {
  assert.match(router, /appealableRemovals: protectedProcedure/);
  assert.match(router, /appealRemoval: protectedProcedure/);
  assert.match(router, /moderationAppeals: adminProcedure/);
  assert.match(router, /reviewModerationAppeal: adminProcedure/);
  assert.match(admin, /trpc\.admin\.moderationAppeals\.useQuery/);
  assert.match(admin, /trpc\.admin\.reviewModerationAppeal\.useMutation/);
  assert.match(admin, /Approve and restore/);
  assert.match(admin, /Reject appeal/);
});

test('Social Feed V2 exposes eligible removal appeals and bounded appeal submission', () => {
  assert.match(page, /trpc\.feed\.appealableRemovals\.useQuery/);
  assert.match(page, /trpc\.feed\.appealRemoval\.useMutation/);
  assert.match(page, /Content removal appeals/);
  assert.match(page, /20–2,000 characters/);
  assert.match(page, /maxLength=\{2000\}/);
});
