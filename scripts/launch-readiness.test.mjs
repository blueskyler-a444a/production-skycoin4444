import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const assessment = readFileSync(new URL('../LAUNCH_READINESS_ASSESSMENT_SPRINT_43.md', import.meta.url), 'utf8');

test('launch assessment is honest and lists critical gaps', () => {
  assert.match(assessment, /not production-ready/);
  assert.match(assessment, /124\/124/);
  assert.match(assessment, /ENABLE_FINANCIAL_FEATURES=false/);
  assert.match(assessment, /Independent security review/);
});
