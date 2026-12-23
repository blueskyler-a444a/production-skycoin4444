import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const pkg = readFileSync(new URL('../package.json', import.meta.url), 'utf8');
const setup = readFileSync(new URL('../DEVELOPER_SETUP_SPRINT_38.md', import.meta.url), 'utf8');

test('release gate includes recent sprint tests', () => {
  assert.match(pkg, /dm-block-awareness.test.mjs/);
  assert.match(pkg, /financial-architecture.test.mjs/);
  assert.match(pkg, /privacy.test.mjs/);
});

test('developer setup notes exist', () => {
  assert.match(setup, /pnpm install/);
  assert.match(setup, /release:gate:test/);
});
