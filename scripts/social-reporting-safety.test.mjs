import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const page = readFileSync(new URL('../client/src/pages/SocialFeedV2.tsx', import.meta.url), 'utf8');
const router = readFileSync(new URL('../server/routers.ts', import.meta.url), 'utf8');
const db = readFileSync(new URL('../server/db.ts', import.meta.url), 'utf8');
const schema = readFileSync(new URL('../drizzle/schema.ts', import.meta.url), 'utf8');

test('feed exposes an authenticated post-reporting workflow with bounded details', () => {
  assert.match(page, /trpc\.feed\.report\.useMutation/);
  assert.match(page, /Report this post/);
  assert.match(page, /maxLength=\{500\}/);
  assert.match(page, /Submit report/);
  assert.match(page, /disabled=\{!isAuthenticated\}/);
});

test('post reports validate reason and persist to the content_reports table', () => {
  const start = router.indexOf('report: protectedProcedure', router.indexOf('// SOCIAL FEED'));
  const end = router.indexOf('post: publicProcedure', start);
  const procedure = router.slice(start, end);
  assert.match(procedure, /z\.enum\(\["spam", "harassment", "hate_speech", "misinformation", "copyright", "violence", "other"\]\)/);
  assert.match(procedure, /rateLimiter\.check/);
  assert.match(procedure, /db\.createContentReport/);
  assert.match(db, /export async function createContentReport/);
  assert.match(db, /db\.insert\(contentReports\)/);
  assert.match(db, /eq\(contentReports\.reporterId, data\.reporterId\)/);
  assert.match(schema, /export const contentReports = mysqlTable\("content_reports"/);
});

test('report persistence rejects missing posts and avoids duplicate pending reports', () => {
  const start = db.indexOf('export async function createContentReport');
  const end = db.indexOf('export async function getPostById', start);
  const fn = db.slice(start, end);
  assert.match(fn, /if \(!post\) return null/);
  assert.match(fn, /eq\(contentReports\.status, "pending"\)/);
  assert.match(fn, /duplicate: true/);
});

test('admin report queue reads durable content reports with bounded filters', () => {
  const start = router.indexOf('contentReportQueue: adminProcedure');
  const end = router.indexOf('fraudAlerts:', start);
  const procedures = router.slice(start, end);
  assert.match(procedures, /db\.getContentReports/);
  assert.match(procedures, /z\.enum\(\["pending", "reviewed", "actioned", "dismissed"\]\)/);
  assert.match(procedures, /max\(100\)/);
  assert.match(db, /export async function getContentReports/);
  assert.match(db, /from\(contentReports\)/);
});

test('admin review persists moderator identity and terminal report status', () => {
  const start = router.indexOf('reviewContentReport: adminProcedure');
  const end = router.indexOf('fraudAlerts:', start);
  const procedure = router.slice(start, end);
  assert.match(procedure, /db\.resolveContentReport/);
  assert.match(procedure, /moderatorId: ctx\.user\.id/);
  const fnStart = db.indexOf('export async function resolveContentReport');
  const fnEnd = db.indexOf('export async function getPostById', fnStart);
  const fn = db.slice(fnStart, fnEnd);
  assert.match(fn, /reviewedBy: data\.moderatorId/);
  assert.match(fn, /reviewedAt: new Date\(\)/);
  assert.match(fn, /"dismissed"/);
  assert.match(fn, /"actioned"/);
  assert.match(fn, /eq\(contentReports\.status, "pending"\)/);
});

test('remove decisions hide the post and record a durable moderator audit event', () => {
  const start = db.indexOf('export async function resolveContentReport');
  const end = db.indexOf('export async function getPostById', start);
  const fn = db.slice(start, end);
  assert.match(fn, /database\.transaction/);
  assert.match(fn, /visibility: "private"/);
  assert.match(fn, /\[Removed by moderation\]/);
  assert.match(fn, /tx\.insert\(moderationLogs\)/);
  assert.match(fn, /moderatorId: data\.moderatorId/);
});

test('admin moderation tab loads persistent reports and wires review actions', () => {
  const admin = readFileSync(new URL('../client/src/pages/AdvancedAdminPanel.tsx', import.meta.url), 'utf8');
  assert.match(admin, /trpc\.admin\.contentReportQueue\.useQuery/);
  assert.match(admin, /trpc\.admin\.reviewContentReport\.useMutation/);
  assert.match(admin, /reportsQuery\.data\.map/);
  assert.match(admin, /reviewReport\.mutate\(\{ reportId: report\.id, action: 'remove' \}\)/);
  assert.match(admin, /No reports in this view/);
});
