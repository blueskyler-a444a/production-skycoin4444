import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const notes = readFileSync(new URL('../SECURITY_HARDENING_SPRINT_42.md', import.meta.url), 'utf8');

test('hardening notes record 124 tests passed', () => {
  assert.match(notes, /124\/124 passed/);
  assert.match(notes, /fail-closed/);
  assert.match(notes, /httpOnly/);
});
