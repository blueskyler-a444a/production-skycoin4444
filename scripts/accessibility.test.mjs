import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const index = readFileSync(new URL('../client/index.html', import.meta.url), 'utf8');
const app = readFileSync(new URL('../client/src/App.tsx', import.meta.url), 'utf8');

test('skip link and main target exist', () => {
  assert.match(index, /Skip to main content/);
  assert.match(app, /id="main-content"/);
});

test('navigation and onboarding routes exist', () => {
  assert.match(app, /Navigation/);
  assert.match(app, /path="\/onboarding"/);
});
