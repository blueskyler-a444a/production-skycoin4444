import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const extended = readFileSync(new URL('../drizzle/0012_schema_extended_tables.sql', import.meta.url), 'utf8');
const products = readFileSync(new URL('../drizzle/0014_supplier_product_submissions.sql', import.meta.url), 'utf8');
const journal = JSON.parse(readFileSync(new URL('../drizzle/meta/_journal.json', import.meta.url), 'utf8'));

test('0012 uses MySQL-compatible ADD COLUMN syntax', () => {
  assert.doesNotMatch(extended, /ADD COLUMN IF NOT EXISTS/);
  assert.match(extended, /ALTER TABLE `users` ADD COLUMN `shadowId` varchar\(20\)/);
  assert.match(extended, /--> statement-breakpoint/);
});

test('0014 separates statements with drizzle breakpoints', () => {
  const statements = products.split('--> statement-breakpoint').map(part => part.trim()).filter(Boolean);
  assert.equal(statements.length, 3);
  assert.match(statements[0], /ADD COLUMN `supplier_id`/);
  assert.match(statements[1], /CREATE INDEX `dhgateProducts_supplier_id_idx`/);
  assert.match(statements[2], /CREATE INDEX `dhgateProducts_review_status_idx`/);
});

test('PGP registration challenge migration is journaled', () => {
  assert.equal(journal.entries.some(entry => entry.tag === '0015_pgp_registration_challenges'), true);
});

test('imageboard migration is journaled and MySQL-compatible', () => {
  const boards = readFileSync(new URL('../drizzle/0018_imageboards.sql', import.meta.url), 'utf8');
  assert.equal(journal.entries.some(entry => entry.tag === '0018_imageboards'), true);
  assert.match(boards, /CREATE TABLE IF NOT EXISTS `imageboards`/);
  assert.doesNotMatch(boards, /ADD COLUMN IF NOT EXISTS/);
  assert.match(boards, /--> statement-breakpoint/);
});

test('economy profitability migration follows imageboards and is MySQL-compatible', () => {
  const economy = readFileSync(new URL('../drizzle/0019_economy_profitability_model.sql', import.meta.url), 'utf8');
  const tags = journal.entries.map(entry => entry.tag);
  assert.equal(tags.includes('0018_imageboards'), true);
  assert.equal(tags.includes('0019_economy_profitability_model'), true);
  assert.ok(tags.indexOf('0018_imageboards') < tags.indexOf('0019_economy_profitability_model'));
  assert.match(economy, /CREATE TABLE IF NOT EXISTS `economy_revenue_ledger`/);
  assert.doesNotMatch(economy, /ADD COLUMN IF NOT EXISTS/);
  assert.match(economy, /--> statement-breakpoint/);
});

test('engagement fun sprint migration follows economy model and is MySQL-compatible', () => {
  const engagement = readFileSync(new URL('../drizzle/0020_engagement_fun_sprint.sql', import.meta.url), 'utf8');
  const tags = journal.entries.map(entry => entry.tag);
  assert.equal(tags.includes('0020_engagement_fun_sprint'), true);
  assert.ok(tags.indexOf('0019_economy_profitability_model') < tags.indexOf('0020_engagement_fun_sprint'));
  assert.match(engagement, /CREATE TABLE IF NOT EXISTS `engagement_profiles`/);
  assert.doesNotMatch(engagement, /ADD COLUMN IF NOT EXISTS/);
  assert.match(engagement, /--> statement-breakpoint/);
});

test('dropship token store AI metering migration follows engagement sprint and is MySQL-compatible', () => {
  const dropship = readFileSync(new URL('../drizzle/0022_dropship_token_store_ai_metering.sql', import.meta.url), 'utf8');
  const tags = journal.entries.map(entry => entry.tag);
  assert.equal(tags.includes('0022_dropship_token_store_ai_metering'), true);
  assert.ok(tags.indexOf('0020_engagement_fun_sprint') < tags.indexOf('0022_dropship_token_store_ai_metering'));
  assert.match(dropship, /CREATE TABLE IF NOT EXISTS `dropship_orders`/);
  assert.match(dropship, /CREATE TABLE IF NOT EXISTS `token_store_purchases`/);
  assert.match(dropship, /CREATE TABLE IF NOT EXISTS `hope_ai_usage_events`/);
  assert.doesNotMatch(dropship, /ADD COLUMN IF NOT EXISTS/);
  assert.match(dropship, /--> statement-breakpoint/);
});
