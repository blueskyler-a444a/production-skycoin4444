import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const summary = readFileSync(new URL('../FINAL_RELEASE_CANDIDATE_SPRINT_44.md', import.meta.url), 'utf8');

test('final summary covers major sprint themes and is honest', () => {
  assert.match(summary, /Block-aware private DMs/);
  assert.match(summary, /fail-closed/);
  assert.match(summary, /not a production launch/);
  assert.match(summary, /124\/124/);
});
