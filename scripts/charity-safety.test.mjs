import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const router = await readFile(new URL('../server/routers.ts', import.meta.url), 'utf8');
const db = await readFile(new URL('../server/db.ts', import.meta.url), 'utf8');
const page = await readFile(new URL('../client/src/pages/Charity.tsx', import.meta.url), 'utf8');
const schema = await readFile(new URL('../drizzle/schema.ts', import.meta.url), 'utf8');
const migration = await readFile(new URL('../drizzle/0009_charity_campaign_review_workflow.sql', import.meta.url), 'utf8');

test('charity donation endpoint fails closed without payment settlement', () => {
  const start = router.indexOf('  charity: router({');
  const end = router.indexOf('\n  }),', start);
  const charityRouter = router.slice(start, end);
  const donateStart = charityRouter.indexOf('    donate: protectedProcedure');
  const donateEnd = charityRouter.indexOf('    donors:', donateStart);
  const donate = charityRouter.slice(donateStart, donateEnd);
  assert.match(donate, /success:\s*false/);
  assert.match(donate, /No funds were moved or recorded/);
  assert.doesNotMatch(donate, /createCharityDonation/);
});

test('public campaign listing only exposes reviewed campaigns', () => {
  assert.match(db, /eq\(charityCampaigns\.isVerified, true\)/);
});

test('new charity campaigns are unverified by default', () => {
  const start = db.indexOf('export async function createCharityCampaign');
  const end = db.indexOf('export async function getCharityCampaignById', start);
  assert.match(db.slice(start, end), /isVerified:\s*false/);
});

test('charity page contains no fabricated sample donor or impact totals', () => {
  assert.doesNotMatch(page, /SkylerDev|CryptoKing|Clean Water Initiative reached 5,000|Verified Partners/);
  assert.match(page, /No donation or disbursement is represented as completed/);
});

test('direct campaign lookup also hides unreviewed campaigns', () => {
  const start = db.indexOf('export async function getCharityCampaignById');
  const end = db.indexOf('export async function getCampaignDonors', start);
  const lookup = db.slice(start, end);
  assert.match(lookup, /eq\(charityCampaigns\.isVerified, true\)/);
  assert.match(lookup, /eq\(charityCampaigns\.status, "active"\)/);
});

test('public donor details and charity voting remain disabled in preview', () => {
  const start = router.indexOf('  charity: router({');
  const end = router.indexOf('\n  }),', start);
  const charityRouter = router.slice(start, end);
  const donorsStart = charityRouter.indexOf('    donors: publicProcedure');
  const leaderboardStart = charityRouter.indexOf('    leaderboard: publicProcedure', donorsStart);
  const donors = charityRouter.slice(donorsStart, leaderboardStart);
  assert.match(donors, /return \[\]/);
  const voteStart = charityRouter.indexOf('    vote: protectedProcedure');
  const statsStart = charityRouter.indexOf('    stats: publicProcedure', voteStart);
  const vote = charityRouter.slice(voteStart, statsStart);
  assert.match(vote, /success: false/);
  assert.match(vote, /not live/);
});


test('charity submissions require organization identity and evidence fields', () => {
  const start = router.indexOf('    create: protectedProcedure', router.indexOf('  charity: router({'));
  const end = router.indexOf('    reviewQueue:', start);
  const create = router.slice(start, end);
  assert.match(create, /organizationName: z\.string\(\)\.min\(2\)/);
  assert.match(create, /organizationCountry: z\.string\(\)\.min\(2\)/);
  assert.match(create, /evidenceUrl: z\.string\(\)\.url\(\)/);
  assert.doesNotMatch(create.match(/evidenceUrl:[^,]+/)?.[0] || '', /optional/);
  assert.match(create, /pending_review/);
});

test('campaign approval and rejection are admin-only and recorded transactionally', () => {
  const start = router.indexOf('    reviewQueue:', router.indexOf('  charity: router({'));
  const end = router.indexOf('    donate:', start);
  const review = router.slice(start, end);
  assert.match(review, /reviewQueue: adminProcedure/);
  assert.match(review, /reviewCampaign: adminProcedure/);
  assert.match(review, /reviewHistory: adminProcedure/);
  assert.match(review, /decision: z\.enum\(\["approved", "rejected"\]\)/);
  assert.match(db, /db\.transaction\(async \(tx\)/);
  assert.match(db, /eq\(charityCampaigns\.reviewStatus, "pending"\)/);
  assert.match(db, /tx\.insert\(charityCampaignReviews\)/);
  assert.match(db, /input\.decision === "approved" && !campaign\.evidenceUrl/);
});

test('review audit records are persisted and schema-backed', () => {
  assert.match(schema, /export const charityCampaignReviews = mysqlTable\("charity_campaign_reviews"/);
  assert.match(schema, /reviewedBy: int\("reviewedBy"\)/);
  assert.match(migration, /CREATE TABLE `charity_campaign_reviews`/);
  assert.match(migration, /KEY `charity_campaign_reviews_campaign_idx`/);
});

test('charity application UI submits organization details but clearly discloses pending review', () => {
  assert.match(page, /Submit a community campaign/);
  assert.match(page, /organizationName: application\.organizationName/);
  assert.match(page, /organizationCountry: application\.organizationCountry/);
  assert.match(page, /Campaign submitted for review/);
  assert.match(page, /donations remain disabled/);
});

test('administrator review interface is linked from admin and never grants public review access', async () => {
  const app = await readFile(new URL('../client/src/App.tsx', import.meta.url), 'utf8');
  const admin = await readFile(new URL('../client/src/pages/Admin.tsx', import.meta.url), 'utf8');
  const reviewPage = await readFile(new URL('../client/src/pages/CharityReviewQueue.tsx', import.meta.url), 'utf8');
  assert.match(app, /\/admin\/charity-review/);
  assert.match(admin, /Charity application review/);
  assert.match(reviewPage, /user\.role !== "admin"/);
  assert.match(reviewPage, /Approve & publish/);
  assert.match(reviewPage, /Required review notes/);
});

test('applicant status endpoint is authenticated and scoped to the requesting user', () => {
  const start = router.indexOf('    myApplications: protectedProcedure', router.indexOf('  charity: router({'));
  const end = router.indexOf('    reviewQueue:', start);
  const endpoint = router.slice(start, end);
  assert.match(endpoint, /ctx\.user\.id/);
  const dbStart = db.indexOf('export async function getMyCharityCampaignApplications');
  const dbEnd = db.indexOf('export async function getPendingCharityCampaignReviews', dbStart);
  const implementation = db.slice(dbStart, dbEnd);
  assert.match(implementation, /eq\(charityCampaigns\.creatorId, userId\)/);
  assert.match(implementation, /reviewStatus: charityCampaigns\.reviewStatus/);
  assert.doesNotMatch(implementation, /reviewNotes|reviewerId|reviewedBy/);
});

test('charity applicant UI exposes status tracking without exposing reviewer notes', () => {
  assert.match(page, /My campaign applications/);
  assert.match(page, /Awaiting review/);
  assert.match(page, /Not approved/);
  assert.match(page, /myApplications\.useQuery/);
  assert.doesNotMatch(page, /reviewNotes/);
});
