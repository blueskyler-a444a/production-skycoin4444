import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const checklist = readFileSync(new URL('../PRODUCTION_CHECKLIST.md', import.meta.url), 'utf8');
const index = readFileSync(new URL('../server/_core/index.ts', import.meta.url), 'utf8');

test('production checklist exists and is honest', () => {
  assert.match(checklist, /Not production-ready/);
  assert.match(checklist, /ENABLE_FINANCIAL_FEATURES=false/);
  assert.match(checklist, /Independent security review/);
});

test('health endpoint includes readiness notes', () => {
  assert.match(index, /financialFeaturesEnabled/);
  assert.match(index, /Does not certify production readiness/);
});
