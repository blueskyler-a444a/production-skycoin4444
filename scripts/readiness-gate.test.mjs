import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const gate = readFileSync(new URL('../scripts/readiness-gate.mjs', import.meta.url), 'utf8');
const checklist = readFileSync(new URL('../PRODUCTION_CHECKLIST.md', import.meta.url), 'utf8');

test('readiness gate checks critical items', () => {
  assert.match(gate, /financialFeaturesEnabled/);
  assert.match(gate, /ENABLE_FINANCIAL_FEATURES=false/);
  assert.match(gate, /financialStatus:/);
});

test('checklist references operational needs', () => {
  assert.match(checklist, /Independent security review/);
});
